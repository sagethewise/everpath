create function public.everpath_spell_catalogue_page(p_after bigint default 0,p_limit integer default 50,p_class text default null,p_search text default null)
returns jsonb language sql stable set search_path='' as $$
with memberships as (
 select spell_id,array_agg(distinct relation_kind order by relation_kind) as relation_kinds,
 min(relation_name) as relation_name,case when count(distinct required_level)=1 then min(required_level) end as class_required_level,max(addon_observations) as addon_observations
 from forever.class_spell_catalogue where p_class is not null and class_slug=p_class group by spell_id
), page as (
 select coalesce(c.spell_id,m.spell_id) as spell_id,
 coalesce(c.catalog_name,c.detail->>'name',m.relation_name) as name,
 coalesce(c.detail_status,'not_indexed') as detail_status,c.detail_source,c.detail_build,
 c.detail->>'rank' as rank,c.detail->>'school' as school,c.detail->>'icon' as icon,
 c.detail->'requiredLevel' as spell_required_level,c.detail->'castTimeMs' as cast_time_ms,c.detail->'cooldownMs' as cooldown_ms,c.detail->'rangeYards' as range_yards,
 m.relation_kinds,m.class_required_level,m.addon_observations
 from forever.spell_catalogue c full join memberships m using(spell_id)
 where (p_class is null or m.spell_id is not null)
 and coalesce(c.spell_id,m.spell_id)>greatest(0,coalesce(p_after,0))
 and (p_search is null or position(lower(left(p_search,100)) in lower(coalesce(c.catalog_name,c.detail->>'name',m.relation_name,'')))>0)
 order by 1 limit greatest(1,least(100,coalesce(p_limit,50)))
)
select jsonb_build_object('source','supabase-archive','attribution','Data from ForeverDB.net','rows',coalesce(jsonb_agg(to_jsonb(page) order by spell_id),'[]'::jsonb),'nextAfter',max(spell_id)) from page
$$;
create function public.everpath_profession_recipe_page(p_profession text,p_after bigint default 0,p_limit integer default 50)
returns jsonb language sql stable set search_path='' as $$
with page as (
 select profession,recipe_id::bigint as recipe_id,recipe_name,catalog_build,identity_status,learn_at_skill,skill_source,skill_thresholds,addon_observations,spell_detail_status
 from forever.profession_recipe_catalogue where profession=p_profession and identity_status<>'owner_conflict'
 and recipe_id::bigint>greatest(0,coalesce(p_after,0))
 order by recipe_id::bigint limit greatest(1,least(100,coalesce(p_limit,50)))
)
select jsonb_build_object('source','supabase-archive','attribution','Data from ForeverDB.net; Everpath addon observations','rows',coalesce(jsonb_agg(to_jsonb(page) order by recipe_id),'[]'::jsonb),'nextAfter',max(recipe_id)) from page
$$;
revoke all on function public.everpath_spell_catalogue_page(bigint,integer,text,text), public.everpath_profession_recipe_page(text,bigint,integer) from public,anon,authenticated;
grant execute on function public.everpath_spell_catalogue_page(bigint,integer,text,text), public.everpath_profession_recipe_page(text,bigint,integer) to service_role;
