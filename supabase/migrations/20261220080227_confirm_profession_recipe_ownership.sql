create table addon_data.profession_recipe_confirmations (
 recipe_id text primary key check (recipe_id ~ '^[1-9][0-9]*$'),
 recipe_name text not null check (length(btrim(recipe_name)) > 0),
 profession text not null check (profession in ('alchemy','leatherworking','enchanting','blacksmithing','tailoring','engineering','cooking','first-aid','fishing','herbalism','mining','skinning','lockpicking')),
 source text not null default 'project_owner_confirmation' check (source='project_owner_confirmation'),
 confirmed_at timestamptz not null default now()
);
alter table addon_data.profession_recipe_confirmations enable row level security;
revoke all on addon_data.profession_recipe_confirmations from public,anon,authenticated,service_role;
grant select on addon_data.profession_recipe_confirmations to service_role;
insert into addon_data.profession_recipe_confirmations(recipe_id,recipe_name,profession) values
('461692','Synthetic Gordok Ogre Suit','leatherworking'),
('1277779','Blessed Moonwell Water','alchemy'),
('1277781','Wisplight Lantern','enchanting'),
('1277783','Drums of Glory','leatherworking');

create or replace view addon_data.profession_recipe_evidence with (security_invoker=true) as
with expanded as (
select o.addon,o.dataset_hash,o.record_id,o.payload_hash,o.addon_version,o.client_build,o.observed_at,
o.payload->>'skillID' as reported_skill_id,r.value->>'recipeID' as recipe_id,r.value->>'name' as recipe_name,r.ordinality as recipe_ordinal
from addon_data.observations o cross join lateral jsonb_array_elements(case when jsonb_typeof(o.payload->'recipes')='array' then o.payload->'recipes' else '[]'::jsonb end) with ordinality r(value,ordinality)
where o.kind='profession_observation' and o.addon='collector'
), labeled as (
select e.*,case reported_skill_id when '129' then 'first-aid' when '165' then 'leatherworking' when '171' then 'alchemy' when '182' then 'herbalism' when '185' then 'cooking' when '186' then 'mining' when '333' then 'enchanting' when '356' then 'fishing' when '393' then 'skinning' when '164' then 'blacksmithing' when '202' then 'engineering' when '197' then 'tailoring' else null::text end as reported_profession
from expanded e
), resolved as (
select l.*, c.profession as confirmed_profession,c.source as confirmation_source,m.*
from labeled l left join addon_data.profession_recipe_confirmations c on c.recipe_id=l.recipe_id and lower(c.recipe_name)=lower(l.recipe_name)
cross join lateral (
select count(*) as n,
count(*) filter(where split_part(p.entity_key,':',1)=l.reported_profession) as exact_n,
min(p.entity_key) as candidate,
min(p.entity_key) filter(where split_part(p.entity_key,':',1)=l.reported_profession) as exact_candidate,
count(*) filter(where split_part(p.entity_key,':',1)=c.profession) as confirmed_n,
min(p.entity_key) filter(where split_part(p.entity_key,':',1)=c.profession) as confirmed_candidate
from forever.provider_entity_index p where p.domain='recipes' and split_part(p.entity_key,':',2)=l.recipe_id and lower(p.name)=lower(l.recipe_name)
) m
)
select addon,dataset_hash,record_id,payload_hash,addon_version,client_build,observed_at,recipe_ordinal,reported_skill_id,reported_profession,recipe_id,recipe_name,n as candidate_count,
case when confirmed_profession is not null then case when confirmed_n=1 then confirmed_candidate else null::text end when exact_n=1 then exact_candidate when n=1 then candidate else null::text end as catalog_entity_key,
case when confirmed_profession is not null then case when confirmed_n=1 then 'owner_confirmed_catalog' when confirmed_n=0 then 'owner_confirmed_missing_catalog' else 'owner_confirmed_ambiguous_catalog' end when exact_n=1 then 'matched_label' when n=1 then 'catalog_reassigned' when n=0 then 'unmatched' else 'ambiguous' end as resolution_status,
false as independently_verified,
coalesce(confirmed_profession,case when exact_n=1 then split_part(exact_candidate,':',1) when n=1 then split_part(candidate,':',1) end) as resolved_profession,
coalesce(confirmation_source,case when exact_n=1 or n=1 then 'provider_catalog_match' else 'unresolved' end) as resolution_source
from resolved;
revoke all on addon_data.profession_recipe_evidence from public,anon,authenticated;
grant select on addon_data.profession_recipe_evidence to service_role;
