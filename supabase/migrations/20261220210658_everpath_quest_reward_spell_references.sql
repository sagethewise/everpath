create or replace function public.everpath_quest_item_links(p_id bigint)
returns jsonb language sql stable security invoker set search_path='' as $$
with quest as (
 select quest_id,name from forever.quests where quest_id=p_id and p_id between 1 and 999999999
 and status in ('indexed','detailed') and coalesce(detail->>'notImplemented','false')<>'true'
), candidates as materialized (
 select p.job_id,p.payload from forever.provider_payloads p
 where p.review_status='source-record' and jsonb_typeof(p.payload->'rewardFrom')='array'
 and (p.payload->'rewardFrom' @> jsonb_build_array(jsonb_build_object('questId',p_id))
 or p.payload->'rewardFrom' @> jsonb_build_array(jsonb_build_object('questId',p_id::text)))
), rewards as (
 select distinct i.entity_key id,i.name,e->>'kind' kind,e->>'source' evidence
 from quest q join candidates p on true join forever.provider_entity_index i on i.detail_job_id=p.job_id and i.domain='items'
 cross join lateral jsonb_array_elements(p.payload->'rewardFrom') e
 where e->>'questId'=q.quest_id::text and lower(e->>'name')=lower(q.name)
 and i.entity_key=p.payload->>'id' and lower(i.name)=lower(p.payload->>'name')
), selected_rewards as materialized (
 select * from rewards order by name,id,kind,evidence limit 100
), enriched as (
 select r.*, coalesce((
  select jsonb_agg(to_jsonb(x) order by x."spellId",x."triggerId")
  from (
   select distinct s.spell_id "spellId", coalesce(s.catalog_name,s.detail->>'name') "spellName", s.detail_status "spellStatus",
    e->>'trigger' trigger, e->>'triggerId' "triggerId",
    coalesce((select jsonb_agg(to_jsonb(c) order by c.profession,c.name) from (
     select distinct c.profession,c.recipe_name name from forever.profession_recipe_catalogue_resolved c
     where c.recipe_id=s.spell_id::text and c.identity_status<>'owner_conflict' and c.spell_detail_status='matched'
      and s.detail_status='matched' and lower(c.recipe_name)=lower(coalesce(s.catalog_name,s.detail->>'name'))
      and lower(p.payload->>'class')='recipe' and e->>'triggerId'='6'
     limit 20)c),'[]'::jsonb) recipes,
    coalesce((select jsonb_agg(distinct c.class_slug order by c.class_slug) from forever.class_spell_catalogue c where c.spell_id=s.spell_id),'[]'::jsonb) classes
   from forever.provider_entity_index i join forever.provider_payloads p on i.detail_job_id=p.job_id
   cross join lateral jsonb_array_elements(case when jsonb_typeof(p.payload->'effects')='array' then p.payload->'effects' else '[]'::jsonb end)e
   join forever.spell_catalogue s on s.spell_id=case when e->>'spellId' ~ '^[1-9][0-9]{0,8}$' then (e->>'spellId')::bigint end
   where i.domain='items' and i.entity_key=r.id and p.review_status='source-record'
   and p.payload->>'id'=i.entity_key and lower(p.payload->>'name')=lower(i.name)
   and s.spell_id between 1 and 999999999 and coalesce(s.catalog_name,s.detail->>'name') is not null
   order by 1,5 limit 10
  )x),'[]'::jsonb) "spellRefs"
 from selected_rewards r
), instances as (
 select distinct i.instance_slug slug,i.evidence from quest q join forever.quest_instances i using(quest_id)
)
select jsonb_build_object('source','supabase-archive','questId',p_id,'exists',exists(select 1 from quest),
 'rewardCount',(select count(*) from rewards),
 'rewardEvidence','item-rewardFrom','directRewardDetailsIncluded',false,
 'rewards',coalesce((select jsonb_agg(to_jsonb(z)) from (select * from enriched order by name,id,kind,evidence)z),'[]'::jsonb),
 'instances',coalesce((select jsonb_agg(to_jsonb(z)) from (select * from instances order by slug,evidence limit 100)z),'[]'::jsonb))
$$;
revoke all on function public.everpath_quest_item_links(bigint) from public,anon,authenticated;
grant execute on function public.everpath_quest_item_links(bigint) to service_role;
