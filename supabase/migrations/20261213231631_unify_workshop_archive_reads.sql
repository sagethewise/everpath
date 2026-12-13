create function public.everpath_read_workshop_record(p_kind text,p_key text) returns jsonb language sql stable security invoker set search_path='' as $$
with current_build as (select build from forever.provider_build_history order by last_seen_at desc limit 1),
 candidates as (
 select p.payload as data,p.build,p.fetched_at as saved_at,'provider-archive'::text as origin,p.meta->'pagination' as pagination
 from forever.provider_sync_queue q join forever.provider_payloads p using(job_id)
 where q.state='saved' and q.params='{}'::jsonb and p.review_status='source-record'
 and coalesce(p.meta->>'coverageStatus','') not in ('schema-unverified','identity-unverified','pagination-mismatch')
 and ((p_kind='class' and p_key in ('druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior') and q.path='classes/'||p_key)
 or (p_kind='spell' and p_key ~ '^[1-9][0-9]{0,8}$' and q.path='spells/'||p_key))
 union all
 select s.payload->'data',coalesce(s.payload->>'build',trim(both '"' from s.game_build)),s.fetched_at,'verified-class-snapshot',s.payload->'pagination'
 from forever.source_snapshots s where p_kind='class' and p_key in ('druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior') and s.provider='foreverdb' and s.endpoint='classes/'||p_key and s.review_status='verified'
 union all
 select s.payload->'data',s.game_build,s.fetched_at,'spell-discovery',s.payload->'pagination'
 from forever.spell_discovery s where p_kind='spell' and p_key ~ '^[1-9][0-9]{0,8}$' and s.spell_id::text=p_key and s.status='fetched'
 ), valid as (
 select c.* from candidates c where c.build ~ '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$' and c.saved_at is not null and jsonb_typeof(c.data)='object'
 and ((p_kind='spell' and c.data->>'id'=p_key and coalesce(c.data->>'name','')<>'')
 or (p_kind='class' and lower(c.data->>'name')=p_key
 and jsonb_array_length(case when jsonb_typeof(c.data->'abilities')='array' then c.data->'abilities' else '[]'::jsonb end)>0
 and jsonb_array_length(case when jsonb_typeof(c.data->'talentTrees')='array' then c.data->'talentTrees' else '[]'::jsonb end)=3
 and not exists(select 1 from jsonb_array_elements(case when jsonb_typeof(c.data->'talentTrees')='array' then c.data->'talentTrees' else '[]'::jsonb end) t where jsonb_array_length(case when jsonb_typeof(t->'talents')='array' then t->'talents' else '[]'::jsonb end)=0)
 and coalesce(c.pagination->>'hasMore','false')<>'true' and nullif(c.pagination->>'nextOffset','') is null and nullif(c.pagination->>'next','') is null))
 ), chosen as (
 select v.*,b.build as current_build from valid v left join current_build b on true order by (v.build=b.build) desc nulls last,v.saved_at desc limit 1
 )
 select jsonb_build_object('data',c.data,'build',c.build,'currentBuild',c.current_build,'archiveStale',c.current_build is not null and c.build<>c.current_build,'savedAt',c.saved_at,'archiveOrigin',c.origin,'dataSource',case p_kind when 'class' then 'supabase-class-snapshot' else 'supabase-snapshot' end,'attribution','Data from ForeverDB.net','attributionUrl','https://foreverdb.net','pagination',coalesce(c.pagination,'{}'::jsonb),'cdnIcon',case when p_kind='spell' then (select 'https://sabqnocmojsvqchufplj.supabase.co/storage/v1/object/public/everpath-media/'||m.storage_path from forever.media_registry m where m.source_url=coalesce(c.data->>'iconUrl',c.data->>'icon',(select s.icon_url from forever.spell_discovery s where s.spell_id::text=p_key and s.game_build=c.build)) and m.status='uploaded' and m.license_status<>'restricted' and m.storage_path ~ '^icons/foreverdb/[0-9]+[.]webp$' limit 1) else null end)
 from chosen c
$$;
revoke all on function public.everpath_read_workshop_record(text,text) from public,anon,authenticated;
grant execute on function public.everpath_read_workshop_record(text,text) to service_role;
comment on function public.everpath_read_workshop_record(text,text) is 'Unified class/spell archive read; prefer current-build structurally valid snapshot, preserve legacy records and existing CDN references. Stale flag reflects last observed build, not gameplay verification.';

