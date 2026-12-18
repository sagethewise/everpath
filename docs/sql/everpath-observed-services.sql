create or replace function public.everpath_observed_services(p_zone text,p_id bigint,p_kind text)
returns jsonb language sql stable security invoker set search_path=''
as $fn$
with expanded as (
 select o.observed_at, v
 from addon_data.observations o
 cross join lateral jsonb_array_elements(case when jsonb_typeof(o.payload->(case p_kind when 'vendor' then 'merchantItems' when 'trainer' then 'trainerServices' end))='array' then o.payload->(case p_kind when 'vendor' then 'merchantItems' when 'trainer' then 'trainerServices' end) else '[]'::jsonb end) v
 where o.kind='npc_observation' and o.quality='observed'
 and p_kind in ('vendor','trainer') and p_id>0 and length(p_zone) between 1 and 90
 and o.payload->'npc'->>'npcID'=p_id::text
 and lower(o.payload->'position'->>'zone')=lower(p_zone)
), projected as (
 select distinct case when p_kind='vendor' then jsonb_build_object('id',v->'itemID','name',v->'name','priceCopper',v->'priceCopper','stack',v->'stackCount','extendedCost',v->'hasExtendedCost','observedAt',observed_at)
 else jsonb_build_object('name',v->'name','rankText',v->'subText','costCopper',v->'costCopper','requiredLevel',v->'requiredLevel','requiredSkill',v->'requiredSkill','requiredSkillRank',v->'requiredSkillRank','observedAt',observed_at) end as record
 from expanded where jsonb_typeof(v)='object'
 order by 1 limit 1000
)
select coalesce(jsonb_agg(record),'[]'::jsonb) from projected;
$fn$;
revoke all on function public.everpath_observed_services(text,bigint,text) from public,anon,authenticated;
grant execute on function public.everpath_observed_services(text,bigint,text) to service_role;