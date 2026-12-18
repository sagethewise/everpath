create or replace function public.everpath_observed_npcs(p_zone text)
returns jsonb language sql stable security invoker set search_path=''
as $fn$
with valid as (
 select (payload->'npc'->>'npcID')::bigint as id,
 payload->'npc'->>'name' as name,
 payload->'position'->>'zone' as zone,
 jsonb_typeof(payload->'merchantItems')='array' as vendor,
 jsonb_typeof(payload->'trainerServices')='array' as trainer,
 observed_at,client_build
 from addon_data.observations
 where kind='npc_observation' and quality='observed'
 and p_zone is not null and length(p_zone) between 1 and 90
 and lower(payload->'position'->>'zone')=lower(p_zone)
 and jsonb_typeof(payload->'npc'->'npcID')='number'
 and payload->'npc'->>'npcID' ~ '^[1-9][0-9]{0,8}$'
 and length(payload->'npc'->>'name') between 1 and 180
), grouped as (
 select id, (array_agg(name order by observed_at desc,name))[1] name,
 (array_agg(zone order by observed_at desc,zone))[1] zone,
 bool_or(coalesce(vendor,false)) vendor,bool_or(coalesce(trainer,false)) trainer,
 count(*) observations,max(observed_at) last_observed
 from valid group by id order by id limit 1000
)
select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'zone',zone,'vendor',vendor,'trainer',trainer,'observations',observations,'lastObserved',last_observed) order by id),'[]'::jsonb) from grouped;
$fn$;
revoke all on function public.everpath_observed_npcs(text) from public,anon,authenticated;
grant execute on function public.everpath_observed_npcs(text) to service_role;