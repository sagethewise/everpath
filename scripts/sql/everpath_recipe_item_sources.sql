-- DB-only recipe material lookup. Never treats addon loot windows as confirmed acquisition.
create or replace function public.everpath_recipe_item_sources(p_item_id bigint, p_name text default null)
returns jsonb language sql stable security invoker set search_path to '' as $$
with item as materialized (
 select i.entity_key id, p.payload->>'name' name, p.payload->>'quality' quality
 from forever.provider_entity_index i join forever.provider_payloads p on p.job_id=i.detail_job_id
 where i.domain='items' and i.entity_key=p_item_id::text and p.payload->>'id'=i.entity_key
 and lower(p.payload->>'name')=lower(i.name)
 and (p_name is null or lower(trim(p_name))=lower(trim(i.name))) and p_item_id between 1 and 100000000
 limit 1
), vendors as (
 select distinct 'vendor' kind, null::text profession, p.payload->>'name' name,
 p.payload->>'zone' zone, i.entity_key source_id, 'vendor_listing' evidence
 from item a join forever.provider_entity_index i on i.domain='vendors'
 join forever.provider_payloads p on p.job_id=i.detail_job_id
 cross join lateral jsonb_array_elements(case when jsonb_typeof(p.payload->'sells')='array' then p.payload->'sells' else '[]'::jsonb end) s
 where p.payload->>'id'=i.entity_key and lower(p.payload->>'name')=lower(i.name)
 and s->>'itemId'=a.id and lower(s->>'name')=lower(a.name)
 and nullif(p.payload->>'zone','') is not null
 order by name,zone,source_id limit 12
), gathering as (
 select distinct 'gathering' kind, split_part(q.path,'/',2) profession, n->>'name' name, z->>'name' zone,
 null::text source_id, 'gathering_reference' evidence
 from item a join forever.provider_sync_queue q on q.path in ('gathering/herbalism','gathering/mining') and q.params='{}'::jsonb
 join forever.provider_payloads p on p.job_id=q.job_id
 cross join lateral jsonb_array_elements(case when jsonb_typeof(p.payload->'nodes')='array' then p.payload->'nodes' else '[]'::jsonb end) n
 cross join lateral jsonb_array_elements(case when jsonb_typeof(n->'topZones')='array' then n->'topZones' else '[]'::jsonb end) z
 where (n->'item'->>'itemId'=a.id and lower(n->'item'->>'name')=lower(a.name))
 or exists(select 1 from jsonb_array_elements(case when jsonb_typeof(n->'alsoGives')='array' then n->'alsoGives' else '[]'::jsonb end) x where x->>'itemId'=a.id and lower(x->>'name')=lower(a.name))
 union
 select distinct 'gathering','fishing','Fishing',z->>'name',null::text,
 case when exists(select 1 from jsonb_array_elements(case when jsonb_typeof(z->'caughtInForever')='array' then z->'caughtInForever' else '[]'::jsonb end) x where x->>'itemId'=a.id and lower(x->>'name')=lower(a.name)) then 'catch_observation' else 'gathering_reference' end
 from item a join forever.provider_sync_queue q on q.path='gathering/fishing' and q.params='{}'::jsonb
 join forever.provider_payloads p on p.job_id=q.job_id
 cross join lateral jsonb_array_elements(case when jsonb_typeof(p.payload->'zones')='array' then p.payload->'zones' else '[]'::jsonb end) z
 where exists(select 1 from jsonb_array_elements((case when jsonb_typeof(z->'loot')='array' then z->'loot' else '[]'::jsonb end)||(case when jsonb_typeof(z->'caughtInForever')='array' then z->'caughtInForever' else '[]'::jsonb end)) x where x->>'itemId'=a.id and lower(x->>'name')=lower(a.name))
 union
 select distinct 'gathering','skinning',b->>'name',z->>'name',b->>'npcId','gathering_reference'
 from item a join forever.provider_sync_queue q on q.path='gathering/skinning' and q.params ? 'zone'
 join forever.provider_payloads p on p.job_id=q.job_id
 cross join lateral jsonb_array_elements(case when jsonb_typeof(p.payload->'zones')='array' then p.payload->'zones' else '[]'::jsonb end) z
 cross join lateral jsonb_array_elements(case when jsonb_typeof(z->'beasts')='array' then z->'beasts' else '[]'::jsonb end) b
 where exists(select 1 from jsonb_array_elements(case when jsonb_typeof(b->'gives')='array' then b->'gives' else '[]'::jsonb end) x where x->>'itemId'=a.id and lower(x->>'name')=lower(a.name))
), addon as (
 select distinct 'addon' kind, lower(o.payload->>'profession') profession, o.payload->>'sourceName' name,
 o.payload->'position'->>'zone' zone,null::text source_id,'loot_window_context' evidence
 from item a join addon_data.observations o on o.kind='gathering'
 where o.payload->>'outcome'='loot_window_observed'
 and exists(select 1 from jsonb_array_elements(case when jsonb_typeof(o.payload->'items')='array' then o.payload->'items' else '[]'::jsonb end) x where x->>'itemID'=a.id)
 order by zone,name limit 12
), sources as (
 select * from vendors union all
 select * from (select * from gathering where nullif(name,'') is not null and nullif(zone,'') is not null order by evidence,zone,name limit 12) g
 union all select * from addon where nullif(name,'') is not null and nullif(zone,'') is not null
)
select jsonb_build_object('item',(select to_jsonb(item.*) from item),'sources',coalesce((select jsonb_agg(to_jsonb(s) order by kind,zone,name) from sources s),'[]'::jsonb),'source','supabase-archive')
$$;
revoke all on function public.everpath_recipe_item_sources(bigint,text) from public, anon, authenticated;
grant execute on function public.everpath_recipe_item_sources(bigint,text) to service_role;
