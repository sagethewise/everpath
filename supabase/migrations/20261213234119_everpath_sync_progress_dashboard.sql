create function public.everpath_sync_progress() returns jsonb language sql stable security invoker set search_path='' as $$
with meta as (
 select p.payload as data,p.build from forever.provider_payloads p join forever.provider_sync_queue q using(job_id) where q.path='meta' and q.params='{}'::jsonb
), catalog_counts as (
 select i.domain,count(*) as n from forever.provider_entity_index i join forever.provider_sync_queue q on q.job_id=i.list_job_id and q.state='saved' group by i.domain
), saved_details as (
 select case q.family when 'items/{id}' then 'items' when 'spells/{id}' then 'spells' when 'creatures/{id}' then 'creatures' when 'vendors/{id}' then 'vendors' when 'itemsets/{id}' then 'itemsets' when 'dungeons/{id}' then 'dungeons' when 'articles/{slug}' then 'articles' when 'classes/{name}' then 'classes' end as domain,split_part(q.path,'/',2) as id
 from forever.provider_sync_queue q where q.state='saved' and q.family in ('items/{id}','spells/{id}','creatures/{id}','vendors/{id}','itemsets/{id}','dungeons/{id}','articles/{slug}','classes/{name}')
 union
 select 'spells',s.spell_id::text from forever.spell_discovery s where s.status='fetched' and s.payload#>>'{data,id}'=s.spell_id::text
), details as (select domain,count(distinct id) as n from saved_details group by domain),
 quest_counts as (
 select count(*) filter(where indexed_at is not null) as catalog,count(*) filter(where indexed_at is not null and status='detailed') as detailed,count(*) filter(where indexed_at is not null and status='not_implemented') as unimplemented from forever.quests
), domains as (
 select x.domain,case when x.domain='classes' then 9 when coalesce(m.data->>x.meta_key,'') ~ '^[0-9]{1,9}$' then (m.data->>x.meta_key)::bigint else null end as expected,
 case when x.domain='quests' then qc.catalog when x.domain='classes' then coalesce(d.n,0) else coalesce(c.n,0) end as catalog,
 case when x.domain='quests' then qc.detailed else coalesce(d.n,0) end as detailed,
 case when x.domain='quests' then qc.unimplemented else 0 end as unimplemented,
 x.ord
 from (values ('quests','quests',1),('dungeons','dungeons',2),('classes','classes',3),('items','items',4),('spells','spells',5),('creatures','creatures',6),('vendors','vendors',7),('itemsets','itemSets',8),('articles','articles',9),('recipes','recipes',10),('zones','zones',11)) x(domain,meta_key,ord)
 left join meta m on true cross join quest_counts qc left join catalog_counts c on c.domain=x.domain left join details d on d.domain=x.domain
), queue_counts as (
 select family,count(*) as total,count(*) filter(where state='saved') as saved,count(*) filter(where state='queued') as pending,count(*) filter(where state='blocked') as blocked,count(*) filter(where state='deferred') as deferred,count(*) filter(where reused_source is not null and state='saved') as reused from forever.provider_sync_queue group by family
), route_counts as (
 select r.route,r.owner,coalesce(q.total,0) as total,coalesce(q.saved,0) as saved,coalesce(q.pending,0) as pending,coalesce(q.blocked,0) as blocked,coalesce(q.deferred,0) as deferred,coalesce(q.reused,0) as reused from forever.provider_endpoint_registry r left join queue_counts q on q.family=r.route
)
select jsonb_build_object('checkedAt',now(),'build',(select build from meta),'source','supabase-archive',
 'manager',(select jsonb_build_object('enabled',enabled,'state',state,'lastWorker',last_worker,'lastDispatchAt',last_dispatch_at,'lastCheckedAt',last_checked_at,'dispatchCount',dispatch_count) from forever.sync_orchestrator),
 'workers',jsonb_build_array((select jsonb_build_object('name','quest','state',status,'active',coalesce(lease_until>now(),false),'requests',total_requests,'batches',batches) from forever.quest_job_control),(select jsonb_build_object('name','provider','state',status,'active',coalesce(lease_until>now(),false),'requests',total_requests,'batches',batches) from forever.provider_sync_control)),
 'budget',(select jsonb_build_object('used',case when budget_day=(now() at time zone 'UTC')::date then day_requests else 0 end,'limit',5000,'day',(now() at time zone 'UTC')::date) from forever.quest_job_control),
 'storage',jsonb_build_object('bytes',pg_database_size(current_database()),'safetyLimit',367001600),
 'domains',(select jsonb_agg(to_jsonb(d)-'ord' order by ord) from domains d),
 'routes',(select jsonb_agg(to_jsonb(r) order by route) from route_counts r),
 'questDeferred',(select count(*) from forever.quests q join forever.quest_sync_state s using(quest_id) where q.status='indexed' and (s.last_http=404 or s.attempts>=3)),
 'gatheringSaved',(select count(*) from forever.provider_sync_queue where path like 'gathering/%' and params ? 'zone' and state='saved'),
 'questIdsWithoutData',(select case when coalesce(data->>'questIdsWithoutData','') ~ '^[0-9]{1,9}$' then (data->>'questIdsWithoutData')::bigint else null end from meta))
$$;
revoke all on function public.everpath_sync_progress() from public,anon,authenticated;
grant execute on function public.everpath_sync_progress() to service_role;
comment on function public.everpath_sync_progress() is 'Aggregate-only archive progress; catalog/detail counts may differ and request totals grow as new IDs/pages are discovered. No credentials or raw source payloads.';

