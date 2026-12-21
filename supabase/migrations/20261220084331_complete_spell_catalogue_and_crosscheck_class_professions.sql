create or replace view forever.provider_sync_runnable with (security_invoker=true) as
select q.job_id from forever.provider_sync_queue q where q.state='queued';
comment on view forever.provider_sync_runnable is 'Complete all catalog spell IDs under daily worker and combined budgets; prioritize class, profession and build delta targets.';
update forever.provider_sync_queue q set priority=least(q.priority,35)
where q.family='spells/{id}' and q.state='queued' and q.path in (
 select 'spells/'||spell_id::text from forever.class_ability_ranks where review_status='verified' and spell_id>0
 union select 'spells/'||spell_id::text from forever.class_talent_ranks where review_status='verified' and spell_id>0
 union select target_path from forever.provider_delta_targets where action='refresh');
update forever.provider_sync_queue q set priority=least(q.priority,45)
where q.family='spells/{id}' and q.state='queued' and q.path in (
 select 'spells/'||split_part(entity_key,':',2) from forever.provider_entity_index where domain='recipes'
 union select 'spells/'||recipe_id from addon_data.profession_recipe_confirmations);

create view forever.spell_catalogue with (security_invoker=true) as
with ids as (
 select entity_key::bigint as spell_id, name as catalog_name from forever.provider_entity_index where domain='spells' and entity_key~'^[1-9][0-9]{0,9}$'
), sources as (
 select i.spell_id,i.catalog_name,q.state as queue_state,
 case when p.payload->>'id'=i.spell_id::text then p.payload end as archive_detail,
 case when p.payload->>'id'=i.spell_id::text then p.build end as archive_build,
 p.fetched_at as archive_at,
 case when s.status='fetched' and s.payload#>>'{data,id}'=i.spell_id::text then s.payload->'data' end as discovery_detail,
 s.game_build as discovery_build,s.fetched_at as discovery_at
 from ids i left join forever.provider_sync_queue q on q.path='spells/'||i.spell_id and q.params='{}'::jsonb
 left join forever.provider_payloads p on p.job_id=q.job_id
 left join forever.spell_discovery s on s.spell_id=i.spell_id
), chosen as (
 select *,archive_detail is not null and (discovery_detail is null or archive_at>=coalesce(discovery_at,'-infinity'::timestamptz)) as prefer_archive
 from sources
)
select spell_id,catalog_name,
 case when prefer_archive then archive_detail when discovery_detail is not null then discovery_detail end as detail,
 case when prefer_archive then archive_build when discovery_detail is not null then discovery_build end as detail_build,
 case when prefer_archive then 'provider_archive' when discovery_detail is not null then 'spell_discovery' end as detail_source,
 case when archive_detail is not null or discovery_detail is not null then 'matched' when queue_state='queued' then 'pending' when queue_state in ('blocked','deferred') then queue_state else 'missing' end as detail_status,
 queue_state
from chosen;

create view forever.class_spell_catalogue with (security_invoker=true) as
with memberships as (
 select split_part(endpoint,'/',2) as class_slug,spell_id,'ability'::text as relation_kind,
 min(ability_name) as relation_name,case when count(distinct required_level)=1 then min(required_level) end as required_level,min(game_build) as source_build
 from forever.class_ability_ranks where review_status='verified' and spell_id>0 group by 1,2
 union all
 select split_part(r.endpoint,'/',2),r.spell_id,'talent',min(n.talent_name),null::integer,min(r.game_build)
 from forever.class_talent_ranks r left join forever.class_talent_nodes n on n.snapshot_id=r.snapshot_id and n.endpoint=r.endpoint and n.talent_id=r.talent_id
 where r.review_status='verified' and r.spell_id>0 group by 1,2
), observed as (
 select lower(o.payload->>'classToken') as class_slug,(s.value->>'spellID')::bigint as spell_id,count(*) as observations
 from addon_data.observations o cross join lateral jsonb_array_elements(case when jsonb_typeof(o.payload->'spells')='array' then o.payload->'spells' else '[]'::jsonb end) s(value)
 where o.kind='character_observation' and s.value->>'spellID'~'^[1-9][0-9]{0,9}$' group by 1,2
)
select m.class_slug,m.spell_id,m.relation_kind,m.relation_name,m.required_level,m.source_build,
 c.catalog_name,coalesce(c.detail_status,'not_indexed') as detail_status,c.detail_source,c.detail_build,c.detail,coalesce(o.observations,0) as addon_observations
from memberships m left join forever.spell_catalogue c using(spell_id)
left join observed o on o.class_slug=m.class_slug and o.spell_id=m.spell_id;

create view forever.profession_recipe_catalogue with (security_invoker=true) as
with provider_recipes as (
 select i.entity_key,split_part(i.entity_key,':',1) as profession,split_part(i.entity_key,':',2) as recipe_id,i.name as recipe_name,
 r.value as recipe,p.build as catalog_build
 from forever.provider_payloads p join forever.provider_sync_queue q using(job_id)
 cross join lateral jsonb_array_elements(case when jsonb_typeof(p.payload->'recipes')='array' then p.payload->'recipes' else '[]'::jsonb end) with ordinality r(value,ordinality)
 join forever.provider_entity_index i on i.domain='recipes' and i.list_job_id=p.job_id and i.list_ordinal=r.ordinality-1 and split_part(i.entity_key,':',2)=r.value->>'spellId' and lower(i.name)=lower(r.value->>'name')
 where q.family='professions/{slug}' and q.state='saved'
), catalog as (
 select p.*,case when c.recipe_id is not null and c.profession<>p.profession then 'owner_conflict' when c.recipe_id is not null then 'owner_confirmed' else 'provider_catalog' end as identity_status
 from provider_recipes p left join addon_data.profession_recipe_confirmations c on c.recipe_id=p.recipe_id and lower(c.recipe_name)=lower(p.recipe_name)
 union all
 select null::text,c.profession,c.recipe_id,c.recipe_name,null::jsonb,null::text,'owner_confirmed_missing_catalog'
 from addon_data.profession_recipe_confirmations c where not exists(select 1 from provider_recipes p where p.recipe_id=c.recipe_id and p.profession=c.profession and lower(p.recipe_name)=lower(c.recipe_name))
), evidence as (
 select resolved_profession as profession,recipe_id,lower(recipe_name) as name,count(*) as addon_observations
 from addon_data.profession_recipe_evidence where resolved_profession is not null group by 1,2,3
)
select c.entity_key,c.profession,c.recipe_id,c.recipe_name,c.catalog_build,c.identity_status,
 case when c.recipe#>>'{learnedFrom,sources,learnAtSkill}'~'^[0-9]{1,4}$' then (c.recipe#>>'{learnedFrom,sources,learnAtSkill}')::integer end as learn_at_skill,
 case when c.recipe#>>'{learnedFrom,sources,learnAtSkill}'~'^[0-9]{1,4}$' then 'provider_learn_at_skill' else 'unknown' end as skill_source,
 c.recipe->'skill' as skill_thresholds,c.recipe->'makes' as makes,c.recipe->'reagents' as reagents,
 coalesce(e.addon_observations,0) as addon_observations,coalesce(s.detail_status,'not_indexed') as spell_detail_status
from catalog c left join evidence e on e.profession=c.profession and e.recipe_id=c.recipe_id and e.name=lower(c.recipe_name)
left join forever.spell_catalogue s on s.spell_id::text=c.recipe_id;
revoke all on forever.spell_catalogue,forever.class_spell_catalogue,forever.profession_recipe_catalogue from public,anon,authenticated;
grant select on forever.spell_catalogue,forever.class_spell_catalogue,forever.profession_recipe_catalogue to service_role;
