-- Item catalogue: saved identities only, bounded reads, no upstream fallback.
create or replace function public.everpath_item_catalogue_page(p_after bigint default 0,p_limit integer default 50,p_search text default null)
returns jsonb language sql stable security invoker set search_path to '' as $$
with candidates as materialized (
 select i.entity_key::bigint id,i.name,i.detail_job_id
 from forever.provider_entity_index i where i.domain='items' and i.entity_key ~ '^[1-9][0-9]{0,8}$'
 and i.entity_key::bigint>greatest(coalesce(p_after,0),0)
 and (nullif(trim(p_search),'') is null or (length(p_search)<=100 and (i.entity_key=trim(p_search) or (trim(p_search)!~ '^[0-9]+$' and strpos(lower(i.name),lower(trim(p_search)))>0))))
 order by i.entity_key::bigint limit least(greatest(coalesce(p_limit,50),1),100)+1
), visible as (
 select c.id,c.name,case when p.payload->>'id'=c.id::text and lower(p.payload->>'name')=lower(c.name) then p.payload->>'class' end category,
 case when p.payload->>'id'=c.id::text and lower(p.payload->>'name')=lower(c.name) then p.payload->>'quality' end quality,
 coalesce(p.payload->>'id'=c.id::text and lower(p.payload->>'name')=lower(c.name),false) detailed
 from candidates c left join forever.provider_payloads p on p.job_id=c.detail_job_id
 order by c.id limit least(greatest(coalesce(p_limit,50),1),100)
)
select jsonb_build_object('source','supabase-archive','rows',coalesce((select jsonb_agg(to_jsonb(v) order by id) from visible v),'[]'::jsonb),'nextAfter',case when (select count(*) from candidates)>least(greatest(coalesce(p_limit,50),1),100) then (select max(id) from visible) end)
$$;
create or replace function public.everpath_item_catalogue_detail(p_id bigint)
returns jsonb language sql stable security invoker set search_path to '' as $$
with item as materialized (
 select i.entity_key::bigint id,i.name,p.payload p,p.build,p.fetched_at
 from forever.provider_entity_index i join forever.provider_payloads p on i.detail_job_id=p.job_id
 where i.domain='items' and i.entity_key=p_id::text and p_id between 1 and 100000000 and p.payload->>'id'=i.entity_key and lower(p.payload->>'name')=lower(i.name)
), recipe_links as (
 select c.profession,c.recipe_id,c.recipe_name,'output' role,c.makes->'count' quantity
 from item a join forever.profession_recipe_catalogue_resolved c on c.makes->>'itemId'=a.id::text and lower(c.makes->>'name')=lower(a.name)
 where c.identity_status<>'owner_conflict'
 union all
 select c.profession,c.recipe_id,c.recipe_name,'reagent',r->'count'
 from item a join forever.profession_recipe_catalogue_resolved c on c.identity_status<>'owner_conflict'
 cross join lateral jsonb_array_elements(case when jsonb_typeof(c.reagents)='array' then c.reagents else '[]'::jsonb end) r
 where r->>'itemId'=a.id::text and lower(r->>'name')=lower(a.name)
), spells as (
 select distinct s.entity_key id,s.name,e->>'trigger' trigger
 from item a cross join lateral jsonb_array_elements(case when jsonb_typeof(a.p->'effects')='array' then a.p->'effects' else '[]'::jsonb end) e
 join forever.provider_entity_index s on s.domain='spells' and s.entity_key=e->>'spellId'
 join forever.provider_payloads d on d.job_id=s.detail_job_id and d.payload->>'id'=s.entity_key and lower(d.payload->>'name')=lower(s.name)
), quests as (
 select distinct q.quest_id id,q.name,q.zone,r->>'source' evidence
 from item a cross join lateral jsonb_array_elements(case when jsonb_typeof(a.p->'rewardFrom')='array' then a.p->'rewardFrom' else '[]'::jsonb end) r
 join forever.quests q on q.quest_id::text=r->>'questId' and lower(q.name)=lower(r->>'name')
), creatures as (
 select distinct c.entity_key id,c.name
 from item a cross join lateral jsonb_array_elements(case when jsonb_typeof(a.p->'droppedByCreatures')='array' then a.p->'droppedByCreatures' else '[]'::jsonb end) e
 join forever.provider_entity_index c on c.domain='creatures' and c.entity_key=e#>>'{}'
 join forever.provider_payloads d on d.job_id=c.detail_job_id and d.payload->>'id'=c.entity_key and lower(d.payload->>'name')=lower(c.name)
)
select jsonb_build_object('source','supabase-archive','item',(select jsonb_build_object('id',id,'name',name,'category',p->>'class','subclass',p->>'subclass','quality',p->>'quality','itemLevel',p->'itemLevel','requiredLevel',p->'requiredLevel','build',build,'savedAt',fetched_at) from item),
 'recipes',coalesce((select jsonb_agg(to_jsonb(x)) from (select distinct * from recipe_links order by role,profession,recipe_id limit 100)x),'[]'::jsonb),
 'recipeCount',(select count(*) from recipe_links),
 'spells',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from spells order by id limit 30)x),'[]'::jsonb),
 'quests',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from quests order by id limit 30)x),'[]'::jsonb),
 'creatures',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from creatures order by id limit 30)x),'[]'::jsonb))
$$;
revoke all on function public.everpath_item_catalogue_page(bigint,integer,text), public.everpath_item_catalogue_detail(bigint) from public,anon,authenticated;
grant execute on function public.everpath_item_catalogue_page(bigint,integer,text),public.everpath_item_catalogue_detail(bigint) to service_role;
