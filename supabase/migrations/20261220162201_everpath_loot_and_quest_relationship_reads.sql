-- Server-only archive relationship reads. No new provider requests.
create or replace function public.everpath_item_instance_loot(p_id bigint)
returns jsonb language sql stable security invoker set search_path='' as $$
with wings(parent_name,slug,guide_slug,wing) as (values
('Scarlet Monastery','sm-graveyard','scarlet-monastery','Graveyard'),
('Scarlet Monastery','sm-library','scarlet-monastery','Library'),
('Scarlet Monastery','sm-armory','scarlet-monastery','Armory'),
('Scarlet Monastery','sm-cathedral','scarlet-monastery','Cathedral'),
('Maraudon','maraudon-foulspore','maraudon','Orange'),
('Maraudon','maraudon-wicked','maraudon','Purple'),
('Maraudon','maraudon-earth','maraudon','Earth Song Falls'),
('Blackrock Spire','lower-blackrock','lower-blackrock',null),
('Blackrock Spire','upper-blackrock','upper-blackrock',null),
('Dire Maul','dire-maul-east','dire-maul','East'),
('Dire Maul','dire-maul-west','dire-maul','West'),
('Dire Maul','dire-maul-north','dire-maul','North'),
('Stratholme','stratholme-living','stratholme','Living'),
('Stratholme','stratholme-undead','stratholme','Undead')
), archived as materialized (
 select p.payload d,p.build,p.fetched_at
 from forever.provider_sync_queue q join forever.provider_payloads p using(job_id)
 where p_id between 1 and 100000000 and q.path ~ '^dungeons/[1-9][0-9]*$'
 and q.params='{"loot":"full"}'::jsonb and q.state='saved' and p.review_status='source-record'
 and q.path='dungeons/'||(p.payload->>'id')
 and coalesce(p.meta->>'coverageStatus','') not in ('identity-unverified','schema-unverified','pagination-mismatch')
 and p.payload->>'kind' in ('dungeon','raid')
), rows as (
 select a.d->>'id' instance_id,a.d->>'name' instance_name,a.d->>'kind' kind,'boss' scope,
 b->>'name' boss,b->>'encounterId' encounter_id,null::text creature,l->>'source' evidence
 from archived a cross join lateral jsonb_array_elements(case when jsonb_typeof(a.d->'bosses')='array' then a.d->'bosses' else '[]'::jsonb end) b
 cross join lateral jsonb_array_elements(case when jsonb_typeof(b->'loot')='array' then b->'loot' else '[]'::jsonb end) l
 where l->>'itemId'=p_id::text and nullif(b->>'name','') is not null
 union all
 select a.d->>'id',a.d->>'name',a.d->>'kind',s.scope,null,null,
 case when s.scope='trash' then l->>'from' end,l->>'source'
 from archived a cross join lateral (values ('trash',a.d->'trashLoot'),('notable',a.d->'notableLoot')) s(scope,items)
 cross join lateral jsonb_array_elements(case when jsonb_typeof(s.items)='array' then s.items else '[]'::jsonb end) l
 where l->>'itemId'=p_id::text
), mapped as (
 select distinct r.*, case when m.n=1 then m.slug end wing_slug,
 case when m.n=1 then 'wing' when exists(select 1 from wings w where w.parent_name=r.instance_name) then 'parent-unassigned' else 'instance' end wing_status
 from rows r left join lateral (
 select count(distinct w.slug) n,min(w.slug) slug
 from wings w join public.forever_instance_guides g on g.slug=w.guide_slug and g.published and g.kind=r.kind
 cross join lateral jsonb_array_elements(case when jsonb_typeof(g.payload->'bosses')='array' then g.payload->'bosses' else '[]'::jsonb end) b
 where r.scope='boss' and w.parent_name=r.instance_name and lower(b->>'name')=lower(r.boss)
 and (w.wing is null or b->>'wing'=w.wing)
 ) m on true
)
select jsonb_build_object('source','supabase-archive','itemId',p_id,'total',(select count(*) from mapped),
 'rows',coalesce((select jsonb_agg(to_jsonb(z)) from (select * from mapped order by instance_name,scope,boss,encounter_id,creature,evidence limit 100)z),'[]'::jsonb))
$$;
revoke all on function public.everpath_item_instance_loot(bigint) from public,anon,authenticated;
grant execute on function public.everpath_item_instance_loot(bigint) to service_role;

-- Inverse of item rewardFrom. Numeric IDs and exact canonical quest/item names only.
create index if not exists provider_reward_from_gin_idx on forever.provider_payloads using gin ((payload->'rewardFrom') jsonb_path_ops)
where jsonb_typeof(payload->'rewardFrom')='array' and review_status='source-record';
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
), instances as (
 select distinct i.instance_slug slug,i.evidence from quest q join forever.quest_instances i using(quest_id)
)
select jsonb_build_object('source','supabase-archive','questId',p_id,'exists',exists(select 1 from quest),
 'rewardCount',(select count(*) from rewards),
 'rewards',coalesce((select jsonb_agg(to_jsonb(z)) from (select * from rewards order by name,id,kind limit 100)z),'[]'::jsonb),
 'instances',coalesce((select jsonb_agg(to_jsonb(z)) from (select * from instances order by slug,evidence limit 100)z),'[]'::jsonb))
$$;
revoke all on function public.everpath_quest_item_links(bigint) from public,anon,authenticated;
grant execute on function public.everpath_quest_item_links(bigint) to service_role;
