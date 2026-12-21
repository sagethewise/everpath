create function public.everpath_read_archived_zone(p_kind text,p_zone text) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare result jsonb; n bigint; expected bigint; pages_ok boolean; first_build text; latest_at timestamptz;begin
 if p_kind not in ('quests','vendors','creatures') or p_zone is null or length(btrim(p_zone)) not between 1 and 90 then return null;end if;
 if p_kind='quests' then
  if not exists(select 1 from forever.quest_job_control where singleton and catalog_complete) then return null;end if;
  select coalesce(jsonb_agg(catalog order by quest_id),'[]'::jsonb),max(indexed_at) into result,latest_at from forever.quests where indexed_at is not null and strpos(lower(zone),lower(btrim(p_zone)))>0 and jsonb_typeof(catalog)='object';
  return jsonb_build_object('data',result,'complete',true,'savedAt',latest_at,'source','supabase-quest-catalog');
 end if;
 -- Only claim completeness when all global catalogue pages are saved, same build,
 -- a terminal page exists and distinct indexed IDs match the provider total.
 select count(*),max((p.meta#>>'{pagination,total}')::bigint),coalesce(bool_and(q.state='saved' and p.meta->>'coverageStatus' in ('page-saved','terminal-page')),false),min(p.build),max(p.fetched_at)
 into n,expected,pages_ok,first_build,latest_at
 from forever.provider_sync_queue q left join forever.provider_payloads p using(job_id)
 where q.path=p_kind and q.mode='list';
 if n=0 or expected is null or not pages_ok or first_build is null or exists(select 1 from forever.provider_sync_queue q join forever.provider_payloads p using(job_id) where q.path=p_kind and q.mode='list' and p.build is distinct from first_build)
 or not exists(select 1 from forever.provider_sync_queue q join forever.provider_payloads p using(job_id) where q.path=p_kind and q.mode='list' and p.meta->>'coverageStatus'='terminal-page')
 or (select count(*) from forever.provider_entity_index where domain=p_kind)<>expected then return null;end if;
 with records as (
 select case when jsonb_typeof(p.payload)='array' then p.payload->i.list_ordinal when jsonb_typeof(p.payload->p_kind)='array' then p.payload->p_kind->i.list_ordinal else null end as record
 from forever.provider_entity_index i join forever.provider_payloads p on p.job_id=i.list_job_id where i.domain=p_kind
 ), located as (
 select record,coalesce(record#>>'{location,zone,n}',record#>>'{location,zone,name}',case when jsonb_typeof(record#>'{location,zone}')='string' then record#>>'{location,zone}' end,record#>>'{zone,n}',record#>>'{zone,name}',case when jsonb_typeof(record->'zone')='string' then record->>'zone' end,record->>'zoneName','') as zone from records
 )
 select coalesce(jsonb_agg(record),'[]'::jsonb) into result from located where strpos(lower(zone),lower(btrim(p_zone)))>0;
 -- A fully indexed list does not prove zone-location coverage; use the live
 -- zone query when no match or when creature locations may be multi-spawn.
 if jsonb_array_length(result)=0 or p_kind='creatures' then return null;end if;
 return jsonb_build_object('data',result,'complete',true,'savedAt',latest_at,'build',first_build,'source','supabase-provider-catalog');
end $$;
revoke all on function public.everpath_read_archived_zone(text,text) from public,anon,authenticated;
grant execute on function public.everpath_read_archived_zone(text,text) to service_role;
comment on function public.everpath_read_archived_zone(text,text) is 'Server-only zone filter. Quest catalogue raw source records; vendor catalogue only after all pages and IDs checked. Creature multi-spawn remains live until validated.';
select cron.schedule('everpath-quest-full-sync','0-59/4 * * * *','select forever.quest_sync_tick();');
select cron.schedule('everpath-provider-full-sync','2-59/4 * * * *','select forever.provider_sync_tick();');
