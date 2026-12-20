create view addon_data.profession_recipe_evidence with (security_invoker=true) as
with expanded as (
select o.addon,o.dataset_hash,o.record_id,o.payload_hash,o.addon_version,o.client_build,o.observed_at,o.payload->>'skillID' reported_skill_id,r.value->>'recipeID' recipe_id,r.value->>'name' recipe_name,r.ordinality recipe_ordinal
from addon_data.observations o cross join lateral jsonb_array_elements(case when jsonb_typeof(o.payload->'recipes')='array' then o.payload->'recipes' else '[]'::jsonb end) with ordinality r(value,ordinality) where o.kind='profession_observation' and o.addon='collector'
), labeled as (
select *,case reported_skill_id when '129' then 'first-aid' when '165' then 'leatherworking' when '171' then 'alchemy' when '182' then 'herbalism' when '185' then 'cooking' when '186' then 'mining' when '333' then 'enchanting' when '356' then 'fishing' when '393' then 'skinning' when '164' then 'blacksmithing' when '202' then 'engineering' when '197' then 'tailoring' end reported_profession from expanded
), resolved as (
select l.*,m.n,m.exact_n,m.candidate,m.exact_candidate from labeled l cross join lateral (select count(*) n,count(*) filter(where split_part(p.entity_key,':',1)=l.reported_profession) exact_n,min(p.entity_key) candidate,min(p.entity_key) filter(where split_part(p.entity_key,':',1)=l.reported_profession) exact_candidate from forever.provider_entity_index p where p.domain='recipes' and split_part(p.entity_key,':',2)=l.recipe_id and lower(p.name)=lower(l.recipe_name)) m
)
select addon,dataset_hash,record_id,payload_hash,addon_version,client_build,observed_at,recipe_ordinal,reported_skill_id,reported_profession,recipe_id,recipe_name,n as candidate_count,case when exact_n=1 then exact_candidate when n=1 then candidate end as catalog_entity_key,case when exact_n=1 then 'matched_label' when n=1 then 'catalog_reassigned' when n=0 then 'unmatched' else 'ambiguous' end as resolution_status, false as independently_verified
from resolved;
revoke all on addon_data.profession_recipe_evidence from public, anon, authenticated;
grant select on addon_data.profession_recipe_evidence to service_role;
comment on view addon_data.profession_recipe_evidence is 'Internal catalog-derived candidate relationships only. Raw payloads preserved; no inference of learning, rank, or independent confirmation.';
