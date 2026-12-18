begin;
create or replace function public.everpath_addon_service_evidence(p_service text,p_zone text default null,p_id bigint default null,p_profession text default null)
returns jsonb language sql stable security invoker set search_path=''
as $fn$
with matching as (
 select o.kind,o.quality,o.client_build
 from addon_data.observations o
 where p_service in ('npc','quest','vendor','trainer','gathering','travel')
 and (p_zone is null or lower(o.payload->'position'->>'zone')=lower(p_zone))
 and (case p_service
 when 'npc' then o.kind='npc_observation' and o.quality='observed'
 when 'quest' then o.kind='quest_observation' and (p_id is null or o.payload->>'questID'=p_id::text)
 when 'vendor' then o.kind='npc_observation' and o.quality='observed' and jsonb_typeof(o.payload->'merchantItems')='array' and (p_id is null or o.payload->'npc'->>'npcID'=p_id::text)
 when 'trainer' then o.kind='npc_observation' and o.quality='observed' and jsonb_typeof(o.payload->'trainerServices')='array' and (p_id is null or o.payload->'npc'->>'npcID'=p_id::text)
 when 'gathering' then o.kind='gathering' and o.quality='observed' and (p_profession is null or o.payload->>'profession'=p_profession)
 when 'travel' then o.kind in ('flight_master_snapshot','transport_journey')
 else false end)
)
select jsonb_build_object('status','available','complete',false,'reviewed',false,'count',count(*),'observed',count(*) filter(where quality='observed'),'needsReview',count(*) filter(where quality='needs_review')) from matching;
$fn$;
revoke all on function public.everpath_addon_service_evidence(text,text,bigint,text) from public,anon,authenticated;
grant execute on function public.everpath_addon_service_evidence(text,text,bigint,text) to service_role;
commit;