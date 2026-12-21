create or replace function public.everpath_read_archived_zone(p_kind text,p_zone text) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare result jsonb; n bigint; expected bigint; actual bigint; pages_ok boolean; first_build text; latest_at timestamptz;begin
 if p_kind not in ('quests','vendors','creatures') or p_zone is null or length(btrim(p_zone)) not between 1 and 90 then return null;end if;
 if p_kind='quests' then
  if not exists(select 1 from forever.quest_job_control where singleton and catalog_complete) then return null;end if;
  select coalesce(jsonb_agg(catalog order by quest_id),'[]'::jsonb),max(indexed_at) into result,latest_at from forever.quests where indexed_at is not null and strpos(lower(zone),lower(btrim(p_zone)))>0 and jsonb_typeof(catalog)='object';
  if jsonb_array_length(result)=0 then return null;end if;
  return jsonb_build_object('data',result,'complete',true,'savedAt',latest_at,'source','supabase-quest-catalog');
 end if;
 -- Only exact source zone filters. Never infer multi-spawn coverage from a global list.
 with pages as (
 select q.state,q.params,p.build,p.fetched_at,p.meta,case when jsonb_typeof(p.payload)='array' then p.payload when jsonb_typeof(p.payload->p_kind)='array' then p.payload->p_kind else null end as records
 from forever.provider_sync_queue q left join forever.provider_payloads p using(job_id)
 where q.path=p_kind and q.mode='page' and lower(q.params->>'zone')=lower(btrim(p_zone))
 ), numbered as (
 select *, (params->>'offset')::bigint as off,coalesce(sum(jsonb_array_length(records)) over(order by (params->>'offset')::bigint rows between unbounded preceding and 1 preceding),0) as expected_offset
 from pages
 )
 select count(*),max((meta#>>'{pagination,total}')::bigint),coalesce(sum(jsonb_array_length(records)),0),
 coalesce(bool_and(state='saved' and records is not null and off=expected_offset and meta->>'coverageStatus' in ('page-saved','terminal-page')),false) and count(distinct build)=1 and count(*) filter(where meta->>'coverageStatus'='terminal-page')=1,
 min(build),max(fetched_at)
 into n,expected,actual,pages_ok,first_build,latest_at from numbered;
 if n=0 or not pages_ok or first_build is null or (expected is not null and expected<>actual) then return null;end if;
 select coalesce(jsonb_agg(x.value order by (q.params->>'offset')::bigint,x.ordinality),'[]'::jsonb) into result from forever.provider_sync_queue q join forever.provider_payloads p using(job_id) cross join lateral jsonb_array_elements(case when jsonb_typeof(p.payload)='array' then p.payload else p.payload->p_kind end) with ordinality x(value,ordinality)
 where q.path=p_kind and q.mode='page' and lower(q.params->>'zone')=lower(btrim(p_zone)) and q.state='saved';
 return jsonb_build_object('data',result,'complete',true,'savedAt',latest_at,'build',first_build,'source','supabase-provider-catalog');
end $$;
comment on function public.everpath_read_archived_zone(text,text) is 'Server-only archive lookup: exact scoped source pages, contiguous pagination and single build required; null means not available.';
with zones as (
 select distinct x->>'name' as name,x->>'id' as id from forever.provider_payloads p join forever.provider_sync_queue q using(job_id) cross join lateral jsonb_array_elements(p.payload) x where q.path='zones' and q.state='saved' and x->>'type'='3' and x->>'id' ~ '^[1-9][0-9]*$' and length(x->>'name') between 1 and 90
 ), seeds as (
 select distinct k as path,jsonb_build_object('zone',name,'limit',100,'offset',0) as params,k as family,'page' as mode,case when name in ('Teldrassil','Elwynn Forest','Durotar','Darkshore') then 6 else 18 end as priority from zones cross join unnest(array['vendors','creatures']) k
 union all
 select 'gathering/'||k,jsonb_build_object('zone',id),'gathering/{slug}','single',case when name in ('Teldrassil','Elwynn Forest','Durotar','Darkshore') then 7 else 19 end from zones cross join unnest(array['herbalism','mining','skinning','fishing']) k
 )
insert into forever.provider_sync_queue(path,params,family,mode,priority) select path,params,family,mode,min(priority) from seeds group by path,params,family,mode on conflict(path,params) do update set priority=least(forever.provider_sync_queue.priority,excluded.priority);
update forever.provider_sync_queue set priority=6 where path='builds/1.60.1.71346' and state='queued';
