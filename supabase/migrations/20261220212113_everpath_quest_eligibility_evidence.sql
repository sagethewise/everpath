-- Read-only evidence for advisory eligibility checks; no player state stored.
create function public.everpath_quest_eligibility(p_id bigint)
returns jsonb language sql stable security invoker set search_path='' as $$
with root as materialized (
 select quest_id id,name,required_level "requiredLevel",faction,status
 from forever.quests where quest_id=p_id and p_id between 1 and 999999999
 and status in ('indexed','detailed') and coalesce(detail->>'notImplemented','false')<>'true'
), candidate as (
 select c.source_version version,
 case when c.payload->>'requiredLevel' ~ '^[0-9]{1,4}$' then (c.payload->>'requiredLevel')::int end "minLevel",
 case when c.payload->>'requiredMaxLevel' ~ '^[0-9]{1,4}$' then (c.payload->>'requiredMaxLevel')::int end "maxLevel",
 case when c.payload->>'requiredClasses' ~ '^[0-9]{1,16}$' then case when (c.payload->>'requiredClasses')::numeric<=9007199254740991 then c.payload->>'requiredClasses' end end "classMask",
 case when c.payload->>'requiredRaces' ~ '^[0-9]{1,16}$' then case when (c.payload->>'requiredRaces')::numeric<=9007199254740991 then c.payload->>'requiredRaces' end end "raceMask",
 case when c.payload#>>'{requiredSkill,0}' ~ '^[1-9][0-9]{0,8}$' and c.payload#>>'{requiredSkill,1}' ~ '^[0-9]{1,4}$' then
  jsonb_build_object('id',(c.payload#>>'{requiredSkill,0}')::bigint,'minimum',(c.payload#>>'{requiredSkill,1}')::int) end skill,
 coalesce((select jsonb_agg(k order by k) from unnest(array['requiredMinRep','requiredMaxRep','requiredSpell','requiredSpecialization','requiredRanks','requiredSourceItems','preQuestSingle','preQuestGroup','exclusiveTo','inGroupWith','availableUntilCompleted','disabledByQuest','availableStartingWith','parentQuest','childQuests','requiredSkill','requiredLevel','requiredMaxLevel','requiredClasses','requiredRaces'])k where c.payload ? k),'[]'::jsonb) fields
 from root r join forever.quest_import_candidates c on c.quest_id=r.id
 where c.provider='questiedb' and c.game_flavor='Forever' and c.source_version='1.1.15'
), links as materialized (
 select distinct c.related_quest_id id,coalesce(q.name,nullif(c.related_name,''),'Quest #'||c.related_quest_id) name,
 c.relation,c.source,coalesce(q.status in ('indexed','detailed') and coalesce(q.detail->>'notImplemented','false')<>'true',false) "catalogued"
 from root r join forever.quest_chains c on c.quest_id=r.id and c.direction='previous'
 left join forever.quests q on q.quest_id=c.related_quest_id
 where c.related_quest_id between 1 and 999999999 and c.related_quest_id<>r.id
), chosen as (select * from links order by relation,source,id limit 100)
select jsonb_build_object('source','supabase-archive','questId',p_id,'quest',(select to_jsonb(r) from root r),
 'candidate',(select to_jsonb(c) from candidate c),'previousCount',(select count(*) from links),
 'previous',coalesce((select jsonb_agg(to_jsonb(z) order by relation,source,id) from chosen z),'[]'::jsonb),
 'reputationCount',coalesce((select case when jsonb_typeof(q.requirements)='array' then jsonb_array_length(q.requirements) else 0 end from root r join forever.quest_reputation q on q.quest_id=r.id),0))
$$;
revoke all on function public.everpath_quest_eligibility(bigint) from public,anon,authenticated;
grant execute on function public.everpath_quest_eligibility(bigint) to service_role;
