create or replace function public.everpath_class_ability_icons(p_class text,p_build text) returns jsonb language sql stable security invoker set search_path='' as $$
with chosen as (
 select public.everpath_read_workshop_record('class',p_class) as record
 where p_class in ('druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior') and p_build ~ '^[0-9]+[.][0-9]+[.][0-9]+[.][0-9]+$'
), ids as (
 select distinct (r->>'spellId')::bigint as id
 from chosen c cross join lateral jsonb_array_elements(case when jsonb_typeof(c.record#>'{data,abilities}')='array' then c.record#>'{data,abilities}' else '[]'::jsonb end) a
 cross join lateral jsonb_array_elements(case when jsonb_typeof(a->'ranks')='array' then a->'ranks' else '[]'::jsonb end) r
 where c.record->>'build'=p_build and r->>'spellId' ~ '^[1-9][0-9]{0,8}$'
), candidates as (
 select i.id,coalesce(case when jsonb_typeof(p.payload->'iconUrl')='string' then p.payload->>'iconUrl' end,case when jsonb_typeof(p.payload->'icon')='string' then p.payload->>'icon' end,p.payload#>>'{icon,url}',p.payload#>>'{media,iconUrl}',p.payload#>>'{media,icon}') as icon,p.fetched_at,1 as preference
 from ids i join forever.provider_sync_queue q on q.path='spells/'||i.id::text and q.params='{}'::jsonb and q.state='saved'
 join forever.provider_payloads p using(job_id)
 where p.build=p_build and p.payload->>'id'=i.id::text and p.review_status='source-record' and coalesce(p.meta->>'coverageStatus','') not in ('identity-unverified','schema-unverified','pagination-mismatch')
 union all
 select i.id,s.icon_url,s.fetched_at,0 from ids i join forever.spell_discovery s on s.spell_id=i.id and s.status='fetched' and s.game_build=p_build and s.payload#>>'{data,id}'=i.id::text
), latest as (
 select distinct on(id) id,icon from candidates where icon ~ '^https://foreverdb[.]net/icons/[0-9]+[.]webp$' order by id,fetched_at desc nulls last,preference desc
)
select coalesce(jsonb_object_agg(l.id::text,l.icon),'{}'::jsonb) from latest l join forever.media_registry m on m.source_url=l.icon and m.status='uploaded' and m.license_status<>'restricted' and m.storage_path ~ '^icons/foreverdb/[0-9]+[.]webp$'
$$;
revoke all on function public.everpath_class_ability_icons(text,text) from public,anon,authenticated;
grant execute on function public.everpath_class_ability_icons(text,text) to service_role;
comment on function public.everpath_class_ability_icons(text,text) is 'Icon map for selected class build; combines validated new archive spells and existing spell snapshots, only existing uploaded registry entries. Does not upload or license artwork.';
