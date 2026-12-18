create or replace function public.everpath_observed_atlas(p_kind text,p_zone text default null,p_id bigint default null,p_profession text default null)
returns jsonb language sql stable security invoker set search_path=''
as $fn$
with records as (
 select jsonb_build_object('id',v->'questID','name',v->'title','level',v->'questLevel','zone',o.payload->'position'->'zone','npcId',o.payload->'npc'->'npcID','npcName',o.payload->'npc'->'name','observedAt',o.observed_at) r
 from addon_data.observations o
 cross join lateral jsonb_array_elements(case when jsonb_typeof(o.payload->'availableQuests')='array' then o.payload->'availableQuests' else '[]'::jsonb end) v
 where p_kind='quest' and o.kind='npc_observation' and o.quality='observed'
 and (p_id is null or v->>'questID'=p_id::text)
 and (p_zone is null or lower(o.payload->'position'->>'zone')=lower(p_zone))
 union all
 select jsonb_build_object('name',coalesce(o.payload->'sourceName',o.payload->'sourceNPC'->'name'),'profession',o.payload->'profession','zone',o.payload->'position'->'zone','observedAt',o.observed_at,'lootObserved',o.payload->'lootObserved','outcome',o.payload->'outcome') r
 from addon_data.observations o
 where p_kind='gathering' and o.kind='gathering' and o.quality='observed'
 and (p_zone is null or lower(o.payload->'position'->>'zone')=lower(p_zone))
 and o.payload->>'profession'=p_profession
 union all
 select jsonb_build_object('id',o.payload->'origin'->'nodeID','name',o.payload->'origin'->'name','npcId',o.payload->'master'->'npcID','npcName',o.payload->'master'->'name','zone',o.payload->'position'->'zone','observedAt',o.observed_at) r
 from addon_data.observations o
 where p_kind='travel' and o.kind='flight_master_snapshot' and o.quality='observed'
), bounded as (select distinct r from records order by r limit 1000)
select coalesce(jsonb_agg(r),'[]'::jsonb) from bounded;
$fn$;
revoke all on function public.everpath_observed_atlas(text,text,bigint,text) from public,anon,authenticated;
grant execute on function public.everpath_observed_atlas(text,text,bigint,text) to service_role;