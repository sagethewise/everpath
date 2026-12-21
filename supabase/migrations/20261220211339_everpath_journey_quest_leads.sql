-- Source-labelled quest leads; never promote candidate restrictions to canonical facts.
create function public.everpath_journey_quests(p_kind text,p_slug text)
returns jsonb language sql stable security invoker set search_path='' as $$
with rules(kind,slug,code) as (values
 ('class','warrior',1),('class','paladin',2),('class','hunter',4),('class','rogue',8),
 ('class','priest',16),('class','shaman',64),('class','mage',128),('class','warlock',256),('class','druid',1024),
 ('profession','alchemy',171),('profession','blacksmithing',164),('profession','cooking',185),('profession','enchanting',333),
 ('profession','engineering',202),('profession','first-aid',129),('profession','fishing',356),('profession','herbalism',182),
 ('profession','leatherworking',165),('profession','mining',186),('profession','skinning',393),('profession','tailoring',197),('profession','lockpicking',633)
), selection as (select * from rules where kind=p_kind and slug=p_slug),
 candidates as materialized (
 select c.quest_id,c.source_version,
 case when s.kind='profession' then (c.payload#>>'{requiredSkill,1}')::int end skill
 from selection s join forever.quest_import_candidates c on c.provider='questiedb' and c.game_flavor='Forever' and c.source_version='1.1.15'
 and case when s.kind='class' then c.payload->'requiredClasses'=to_jsonb(s.code)
 else c.payload#>>'{requiredSkill,0}'=s.code::text and c.payload#>>'{requiredSkill,1}' ~ '^[0-9]{1,4}$' end
), curated as (
 select r.quest_id,r.source from selection s join forever.class_quest_references r on s.kind='class' and r.class_slug=s.slug
), recipe_records as materialized (
 select c.recipe_id,c.recipe_name,c.learn_at_skill,c.skill_source,p.payload->'recipes'->(i.list_ordinal::integer) raw
 from selection s join forever.profession_recipe_catalogue_resolved c on s.kind='profession' and c.profession=s.slug and c.identity_status<>'owner_conflict'
 join forever.provider_entity_index i on i.domain='recipes' and i.entity_key=c.profession||':'||c.recipe_id and lower(i.name)=lower(c.recipe_name)
 join forever.provider_payloads p on p.job_id=i.list_job_id and p.review_status='source-record'
 join forever.provider_sync_queue j on j.job_id=p.job_id and j.family='professions/{slug}' and j.state='saved'
 where c.recipe_id ~ '^[1-9][0-9]{0,8}$' and p.payload->'recipes'->(i.list_ordinal::integer)->>'spellId'=c.recipe_id
 and lower(p.payload->'recipes'->(i.list_ordinal::integer)->>'name')=lower(c.recipe_name)
), recipe_links as materialized (
 select distinct q.quest_id,r.recipe_id::bigint "spellId",r.recipe_name name,r.learn_at_skill "learnAtSkill",r.skill_source "skillSource",
 case when e->'inForeverClient'='true'::jsonb then true when e->'inForeverClient'='false'::jsonb then false end "inForeverClient"
 from recipe_records r cross join lateral jsonb_array_elements(case when jsonb_typeof(r.raw#>'{learnedFrom,sources,quests}')='array' then r.raw#>'{learnedFrom,sources,quests}' else '[]'::jsonb end)e
 join forever.quests q on q.quest_id=case when e->>'questId' ~ '^[1-9][0-9]{0,8}$' then (e->>'questId')::bigint end and lower(q.name)=lower(e->>'name')
), ids as (
 select quest_id from candidates union select quest_id from curated union select quest_id from recipe_links
), rows as materialized (
 select q.quest_id id,q.name,q.faction,q.zone,q.required_level "requiredLevel",q.status,
 coalesce((select jsonb_agg(distinct c.source_version order by c.source_version) from candidates c where c.quest_id=q.quest_id),'[]'::jsonb) "candidateVersions",
 (select max(c.skill) from candidates c where c.quest_id=q.quest_id) "candidateSkill",
 coalesce((select jsonb_agg(distinct c.source order by c.source) from curated c where c.quest_id=q.quest_id),'[]'::jsonb) "curatedSources",
 coalesce((select jsonb_agg(to_jsonb(r)-'quest_id' order by r."spellId") from (select * from recipe_links r where r.quest_id=q.quest_id order by r."spellId" limit 30) r),'[]'::jsonb) recipes
 from ids join forever.quests q using(quest_id)
 where q.status in ('indexed','detailed') and coalesce(q.detail->>'notImplemented','false')<>'true'
), selected as (select * from rows order by "requiredLevel" nulls last,id limit 250)
select jsonb_build_object('source','supabase-archive','kind',p_kind,'slug',p_slug,'valid',exists(select 1 from selection),
 'total',(select count(*) from rows),'rows',coalesce((select jsonb_agg(to_jsonb(s) order by s."requiredLevel" nulls last,s.id) from selected s),'[]'::jsonb))
$$;
revoke all on function public.everpath_journey_quests(text,text) from public,anon,authenticated;
grant execute on function public.everpath_journey_quests(text,text) to service_role;
