-- Exact Spell ID + recipe name; Efficient Games trainer export, CC BY 4.0.
-- Trainer evidence is separate from original provider payloads.
create table if not exists forever.profession_recipe_trainer_skill (
 profession text not null,
 recipe_id text not null check (recipe_id ~ '^[1-9][0-9]{0,9}$'),
 recipe_name text not null,
 skill integer not null check (skill between 1 and 999),
 trainer_evidence jsonb not null check (jsonb_typeof(trainer_evidence)='array' and jsonb_array_length(trainer_evidence)>0),
 source text not null default 'https://github.com/JIVESCORP/eg-link-output-wowf',
 license text not null default 'CC BY 4.0',
 primary key(profession,recipe_id,recipe_name)
);
alter table forever.profession_recipe_trainer_skill enable row level security;
revoke all on forever.profession_recipe_trainer_skill from public,anon,authenticated;
grant select on forever.profession_recipe_trainer_skill to service_role;
insert into forever.profession_recipe_trainer_skill(profession,recipe_id,recipe_name,skill,trainer_evidence)
values
('alchemy','1230564','Mana Well',20,'[{"trainer":3347,"skill":20,"build":"1.60.1.71139"},{"trainer":4160,"skill":20,"build":"1.60.1.71139"},{"trainer":5499,"skill":20,"build":"1.60.1.71139"},{"trainer":5500,"skill":20,"build":"1.60.1.71139"},{"trainer":11042,"skill":20,"build":"1.60.1.71139"},{"trainer":11046,"skill":20,"build":"1.60.1.71139"},{"trainer":253004,"skill":20,"build":"1.60.1.71139"},{"trainer":259585,"skill":20,"build":"1.60.1.71139"}]'::jsonb),
('alchemy','1249630','Cerulean Dye',40,'[{"trainer":3347,"skill":40,"build":"1.60.1.71139"},{"trainer":4160,"skill":40,"build":"1.60.1.71139"},{"trainer":5499,"skill":40,"build":"1.60.1.71139"},{"trainer":5500,"skill":40,"build":"1.60.1.71139"},{"trainer":11042,"skill":40,"build":"1.60.1.71139"},{"trainer":11046,"skill":40,"build":"1.60.1.71139"},{"trainer":253004,"skill":40,"build":"1.60.1.71139"},{"trainer":259585,"skill":40,"build":"1.60.1.71139"}]'::jsonb),
('alchemy','1249631','Magenta Dye',120,'[{"trainer":3347,"skill":120,"build":"1.60.1.71139"},{"trainer":4160,"skill":120,"build":"1.60.1.71139"},{"trainer":5499,"skill":120,"build":"1.60.1.71139"},{"trainer":11042,"skill":120,"build":"1.60.1.71139"},{"trainer":259585,"skill":120,"build":"1.60.1.71139"}]'::jsonb),
('alchemy','1249632','Viridian Dye',215,'[{"trainer":4160,"skill":215,"build":"1.60.1.71139"},{"trainer":259585,"skill":215,"build":"1.60.1.71139"}]'::jsonb),
('alchemy','1249633','Sulfuric Acid',40,'[{"trainer":3347,"skill":40,"build":"1.60.1.71139"},{"trainer":4160,"skill":40,"build":"1.60.1.71139"},{"trainer":5499,"skill":40,"build":"1.60.1.71139"},{"trainer":5500,"skill":40,"build":"1.60.1.71139"},{"trainer":11042,"skill":40,"build":"1.60.1.71139"},{"trainer":11046,"skill":40,"build":"1.60.1.71139"},{"trainer":253004,"skill":40,"build":"1.60.1.71139"},{"trainer":259585,"skill":40,"build":"1.60.1.71139"}]'::jsonb),
('alchemy','2329','Elixir of Minor Strength',15,'[{"trainer":3347,"skill":15,"build":"1.60.1.71139"},{"trainer":4160,"skill":15,"build":"1.60.1.71139"},{"trainer":5499,"skill":15,"build":"1.60.1.71139"},{"trainer":5500,"skill":15,"build":"1.60.1.71139"},{"trainer":11042,"skill":15,"build":"1.60.1.71139"},{"trainer":11046,"skill":15,"build":"1.60.1.71139"},{"trainer":253004,"skill":15,"build":"1.60.1.71139"},{"trainer":259585,"skill":15,"build":"1.60.1.71139"}]'::jsonb),
('blacksmithing','1230171','Sharpening Wheel',20,'[{"trainer":2836,"skill":20,"build":"1.60.1.71139"},{"trainer":259250,"skill":20,"build":"1.60.1.71139"}]'::jsonb),
('enchanting','1230643','Enchanted Lute',20,'[{"trainer":4616,"skill":20,"build":"1.60.1.71139"},{"trainer":257004,"skill":20,"build":"1.60.1.71139"}]'::jsonb),
('engineering','1230656','Reagent Bot',20,'[{"trainer":251684,"skill":20,"build":"1.60.1.71139"}]'::jsonb),
('first-aid','1230117','First Aid Kit',20,'[{"trainer":2327,"skill":20,"build":"1.60.1.71139"},{"trainer":2329,"skill":20,"build":"1.60.1.71139"},{"trainer":3373,"skill":20,"build":"1.60.1.71139"},{"trainer":4211,"skill":20,"build":"1.60.1.71139"},{"trainer":4591,"skill":20,"build":"1.60.1.71139"},{"trainer":5759,"skill":20,"build":"1.60.1.71139"},{"trainer":5943,"skill":20,"build":"1.60.1.71139"}]'::jsonb),
('first-aid','1244431','Minor Healing Potion',1,'[{"trainer":2327,"skill":1,"build":"1.60.1.71139"},{"trainer":2329,"skill":1,"build":"1.60.1.71139"},{"trainer":3373,"skill":1,"build":"1.60.1.71139"},{"trainer":4211,"skill":1,"build":"1.60.1.71139"},{"trainer":4591,"skill":1,"build":"1.60.1.71139"},{"trainer":5759,"skill":1,"build":"1.60.1.71139"},{"trainer":5943,"skill":1,"build":"1.60.1.71139"}]'::jsonb),
('first-aid','1244432','Lesser Healing Potion',55,'[{"trainer":2327,"skill":55,"build":"1.60.1.71139"},{"trainer":2329,"skill":55,"build":"1.60.1.71139"},{"trainer":3373,"skill":55,"build":"1.60.1.71139"},{"trainer":4211,"skill":55,"build":"1.60.1.71139"},{"trainer":4591,"skill":55,"build":"1.60.1.71139"},{"trainer":5759,"skill":55,"build":"1.60.1.71139"},{"trainer":5943,"skill":55,"build":"1.60.1.71139"}]'::jsonb),
('first-aid','1244433','Healing Potion',110,'[{"trainer":2327,"skill":110,"build":"1.60.1.71139"},{"trainer":2329,"skill":110,"build":"1.60.1.71139"},{"trainer":3373,"skill":110,"build":"1.60.1.71139"},{"trainer":4211,"skill":110,"build":"1.60.1.71139"},{"trainer":4591,"skill":110,"build":"1.60.1.71139"},{"trainer":5759,"skill":110,"build":"1.60.1.71139"},{"trainer":5943,"skill":110,"build":"1.60.1.71139"}]'::jsonb),
('first-aid','1259342','Simple Poultice',90,'[{"trainer":2327,"skill":90,"build":"1.60.1.71139"},{"trainer":2329,"skill":90,"build":"1.60.1.71139"},{"trainer":3373,"skill":90,"build":"1.60.1.71139"},{"trainer":4211,"skill":90,"build":"1.60.1.71139"},{"trainer":4591,"skill":90,"build":"1.60.1.71139"},{"trainer":5759,"skill":90,"build":"1.60.1.71139"},{"trainer":5943,"skill":90,"build":"1.60.1.71139"}]'::jsonb),
('first-aid','1259347','Woolen Tourniquet',120,'[{"trainer":2327,"skill":120,"build":"1.60.1.71139"},{"trainer":2329,"skill":120,"build":"1.60.1.71139"},{"trainer":3373,"skill":120,"build":"1.60.1.71139"},{"trainer":4211,"skill":120,"build":"1.60.1.71139"},{"trainer":4591,"skill":120,"build":"1.60.1.71139"},{"trainer":5759,"skill":120,"build":"1.60.1.71139"},{"trainer":5943,"skill":120,"build":"1.60.1.71139"}]'::jsonb),
('fishing','1229745','Fish Bowl',20,'[{"trainer":1651,"skill":20,"build":"1.60.1.71139"},{"trainer":1683,"skill":20,"build":"1.60.1.71139"},{"trainer":3179,"skill":20,"build":"1.60.1.71139"},{"trainer":3332,"skill":20,"build":"1.60.1.71139"},{"trainer":257008,"skill":20,"build":"1.60.1.71139"},{"trainer":3028,"skill":20,"build":"1.60.1.71309"}]'::jsonb),
('herbalism','1229705','Incense Candle',20,'[{"trainer":4204,"skill":20,"build":"1.60.1.71139"},{"trainer":12025,"skill":20,"build":"1.60.1.71139"},{"trainer":4614,"skill":20,"build":"1.60.1.71309"}]'::jsonb),
('leatherworking','1229432','Camp Tent',20,'[{"trainer":1466,"skill":20,"build":"1.60.1.71139"},{"trainer":4212,"skill":20,"build":"1.60.1.71139"},{"trainer":5127,"skill":20,"build":"1.60.1.71139"},{"trainer":5564,"skill":20,"build":"1.60.1.71139"},{"trainer":11081,"skill":20,"build":"1.60.1.71139"},{"trainer":11097,"skill":20,"build":"1.60.1.71139"},{"trainer":251993,"skill":20,"build":"1.60.1.71139"}]'::jsonb),
('skinning','1229517','Camp Chair',20,'[{"trainer":6291,"skill":20,"build":"1.60.1.71139"}]'::jsonb),
('tailoring','1229504','Faction Banner',20,'[{"trainer":3363,"skill":20,"build":"1.60.1.71139"},{"trainer":3523,"skill":20,"build":"1.60.1.71139"},{"trainer":11048,"skill":20,"build":"1.60.1.71139"}]'::jsonb),
('tailoring','1263425','Faction Banner',20,'[{"trainer":1300,"skill":20,"build":"1.60.1.71309"},{"trainer":5567,"skill":20,"build":"1.60.1.71139"},{"trainer":252380,"skill":20,"build":"1.60.1.71139"}]'::jsonb)
on conflict(profession,recipe_id,recipe_name) do nothing;
create or replace view forever.profession_recipe_catalogue_resolved with (security_invoker=true) as
select c.entity_key,c.profession,c.recipe_id,c.recipe_name,c.catalog_build,c.identity_status,
case when t.skill is not null and c.learn_at_skill is not null and t.skill<>c.learn_at_skill then null
else coalesce(c.learn_at_skill,t.skill) end as learn_at_skill,
case when t.skill is not null and c.learn_at_skill is not null and t.skill<>c.learn_at_skill then 'conflict'
when c.learn_at_skill is not null then c.skill_source
when t.skill is not null then 'trainer_exact_id'
else c.skill_source end as skill_source,
c.skill_thresholds,c.makes,c.reagents,c.addon_observations,c.spell_detail_status,
case when t.skill is not null then jsonb_array_length(t.trainer_evidence) else 0 end as trainer_observations
from forever.profession_recipe_catalogue c left join forever.profession_recipe_trainer_skill t
on t.profession=c.profession and t.recipe_id=c.recipe_id and t.recipe_name=c.recipe_name;
revoke all on forever.profession_recipe_catalogue_resolved from public,anon,authenticated;
grant select on forever.profession_recipe_catalogue_resolved to service_role;
create or replace function public.everpath_profession_recipe_page(p_profession text,p_after bigint default 0,p_limit integer default 50)
returns jsonb language sql stable security invoker set search_path to '' as $function$
with page as (
select profession,recipe_id::bigint as recipe_id,recipe_name,catalog_build,identity_status,learn_at_skill,skill_source,skill_thresholds,addon_observations,spell_detail_status,trainer_observations
from forever.profession_recipe_catalogue_resolved where profession=p_profession and identity_status<>'owner_conflict'
and recipe_id::bigint>greatest(0,coalesce(p_after,0))
order by recipe_id::bigint limit greatest(1,least(100,coalesce(p_limit,50)))
)
select jsonb_build_object('source','supabase-archive','attribution','Data from ForeverDB.net; Everpath addon observations; Efficient Games (CC BY 4.0)','rows',coalesce(jsonb_agg(to_jsonb(page) order by recipe_id),'[]'::jsonb),'nextAfter',max(recipe_id)) from page
$function$;
revoke all on function public.everpath_profession_recipe_page(text,bigint,integer) from public,anon,authenticated;
grant execute on function public.everpath_profession_recipe_page(text,bigint,integer) to service_role;