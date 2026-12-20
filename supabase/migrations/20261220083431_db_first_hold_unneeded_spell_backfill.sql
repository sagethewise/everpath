create view forever.provider_sync_runnable with (security_invoker=true) as
select q.job_id
from forever.provider_sync_queue q
where q.state='queued'
and (
 q.family <> 'spells/{id}'
 or q.priority < 85
 or q.refresh_required
 or q.path in (select d.target_path from forever.provider_delta_targets d where d.action='refresh')
 or q.path in (select 'spells/'||split_part(i.entity_key,':',2) from forever.provider_entity_index i where i.domain='recipes')
 or q.path in (select 'spells/'||c.recipe_id from addon_data.profession_recipe_confirmations c)
);
revoke all on forever.provider_sync_runnable from public,anon,authenticated;
grant select on forever.provider_sync_runnable to service_role;
comment on view forever.provider_sync_runnable is 'DB-first: retain baseline spell jobs, but automatically fetch only catalog recipes, owner-confirmed recipes, build delta targets, or explicitly prioritized/refresh-required jobs.';

CREATE OR REPLACE FUNCTION public.everpath_provider_sync_next(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare j forever.provider_sync_control%rowtype;r forever.provider_sync_queue%rowtype;current_build text;begin
 select * into j from forever.provider_sync_control where singleton;
 if not j.claimed or j.lease_until<=now() or j.token_hash is distinct from encode(extensions.digest(p_token,'sha256'),'hex') then raise exception 'Invalid lease';end if;
 select p.build into current_build from forever.provider_sync_queue q join forever.provider_payloads p using(job_id) where q.path='meta' and q.params='{}'::jsonb;
 if current_build is not null then
 update forever.provider_sync_queue q set state='saved',saved_at=now(),reused_source='spell_discovery' where q.state='queued' and not q.refresh_required and q.family='spells/{id}' and exists(select 1 from forever.spell_discovery s where q.path='spells/'||s.spell_id::text and s.status='fetched' and s.game_build=current_build);
 update forever.provider_sync_queue q set state='saved',saved_at=now(),reused_source='source_snapshots' where q.state='queued' and not q.refresh_required and q.family='classes/{name}' and exists(select 1 from forever.source_snapshots s where s.endpoint=q.path and s.review_status='verified' and trim(both '"' from s.game_build)=current_build);
 end if;
 select * into r from forever.provider_sync_queue where state='queued' and job_id in (select job_id from forever.provider_sync_runnable) and next_attempt_at<=now() order by priority,job_id limit 1;
 if not found then return jsonb_build_object('job',null,'pending',(select count(*) from forever.provider_sync_runnable),'deferred',(select count(*) from forever.provider_sync_queue where state in ('deferred','blocked')));end if;
 return jsonb_build_object('job',jsonb_build_object('id',r.job_id,'path',r.path,'params',r.params,'family',r.family,'mode',r.mode,'priority',r.priority));
end $function$;

CREATE OR REPLACE FUNCTION forever.sync_orchestrator_tick()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare q forever.quest_job_control%rowtype; p forever.provider_sync_control%rowtype; o forever.sync_orchestrator%rowtype; qe boolean; pe boolean; picked text; reason text;
begin
 -- Same lock order as the workers, so one manager dispatch cannot race their claims.
 select * into q from forever.quest_job_control where singleton for update;
 select * into p from forever.provider_sync_control where singleton for update;
 select * into o from forever.sync_orchestrator where singleton for update;
 if not o.enabled then reason:='paused';
 elsif coalesce(q.lease_until,'-infinity'::timestamptz)>now() or coalesce(p.lease_until,'-infinity'::timestamptz)>now() then reason:='worker-active';
 elsif pg_database_size(current_database())>=367001600 then reason:='capacity-wait';
 elsif ((case when q.budget_day=(now() at time zone 'UTC')::date then q.day_requests else 0 end)>=8000 or (case when q.budget_day=(now() at time zone 'UTC')::date then q.day_requests else 0 end)+coalesce((select b.daily_hits from everpath_limits.provider_budget b where b.id and b.utc_day=(now() at time zone 'UTC')::date),0)>=9900) then reason:='daily-budget-wait';
 elsif (q.status='quota-wait' and q.next_tick_at>now()) or (p.status='quota-wait' and p.next_tick_at>now()) then reason:='provider-quota-wait';
 elsif not exists(select 1 from vault.secrets where name='everpath_quest_sync_provider') then reason:='credential-missing';
 else
  perform forever.plan_catalog_refresh();
  select * into q from forever.quest_job_control where singleton;
  select * into p from forever.provider_sync_control where singleton;
  -- A daily build check or another approved discovery operation can add new provider jobs.
  -- Never automatically resume a failed or explicitly stopped worker.
  if p.status in ('completed','completed-with-deferred') and exists(select 1 from forever.provider_sync_runnable) then
   update forever.provider_sync_control set status='running',next_tick_at=now(),updated_at=now() where singleton;
   p.status:='running';p.next_tick_at:=now();
  end if;
  qe:=q.status in ('running','quota-wait','retry-wait') and q.next_tick_at<=now();
  pe:=p.status in ('ready','running','quota-wait','retry-wait','capacity-wait') and p.next_tick_at<=now();
  if qe and pe then picked:=case when o.last_worker='quest' then 'provider' else 'quest' end;
  elsif qe then picked:='quest';
  elsif pe then picked:='provider';
  end if;
  if picked='quest' then
   perform forever.quest_sync_tick();
   if exists(select 1 from forever.quest_job_control where singleton and lease_until>now()) then reason:='dispatched-quest';else picked:=null;reason:='quest-not-dispatched';end if;
  elsif picked='provider' then
   perform forever.provider_sync_tick();
   if exists(select 1 from forever.provider_sync_control where singleton and lease_until>now()) then reason:='dispatched-provider';else picked:=null;reason:='provider-not-dispatched';end if;
  elsif q.status in ('completed','completed-with-deferred') and p.status in ('completed','completed-with-deferred') then reason:=case when q.status='completed' and p.status='completed' then 'queues-drained' else 'review-required' end;
  elsif q.status in ('failed','stopped','awaiting-key') and p.status in ('failed','stopped','completed','completed-with-deferred') or p.status in ('failed','stopped') and q.status in ('completed','completed-with-deferred') then reason:='review-required';
  else reason:='waiting';
  end if;
 end if;
 update forever.sync_orchestrator set state=reason,last_checked_at=now(),updated_at=now(),
 last_worker=coalesce(picked,last_worker),last_dispatch_at=case when picked is not null then now() else last_dispatch_at end,
 dispatch_count=dispatch_count+case when picked is not null then 1 else 0 end where singleton;
end $function$;

CREATE OR REPLACE FUNCTION public.everpath_sync_progress()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
 select family,count(*) as total,count(*) filter(where state='saved') as saved,count(*) filter(where state='queued' and job_id in (select job_id from forever.provider_sync_runnable)) as pending,count(*) filter(where state='queued' and job_id not in (select job_id from forever.provider_sync_runnable)) as held,count(*) filter(where state='blocked') as blocked,count(*) filter(where state='deferred') as deferred,count(*) filter(where reused_source is not null and state='saved') as reused from forever.provider_sync_queue group by family
), route_counts as (
 select r.route,r.owner,coalesce(q.total,0) as total,coalesce(q.saved,0) as saved,coalesce(q.pending,0) as pending,coalesce(q.held,0) as held,coalesce(q.blocked,0) as blocked,coalesce(q.deferred,0) as deferred,coalesce(q.reused,0) as reused from forever.provider_endpoint_registry r left join queue_counts q on q.family=r.route
)
select jsonb_build_object('checkedAt',now(),'build',(select build from meta),'source','supabase-archive',
 'manager',(select jsonb_build_object('enabled',enabled,'state',state,'lastWorker',last_worker,'lastDispatchAt',last_dispatch_at,'lastCheckedAt',last_checked_at,'dispatchCount',dispatch_count) from forever.sync_orchestrator),
 'workers',jsonb_build_array((select jsonb_build_object('name','quest','state',status,'active',coalesce(lease_until>now(),false),'requests',total_requests,'batches',batches) from forever.quest_job_control),(select jsonb_build_object('name','provider','state',status,'active',coalesce(lease_until>now(),false),'requests',total_requests,'batches',batches) from forever.provider_sync_control)),
 'budget',(select jsonb_build_object('used',case when budget_day=(now() at time zone 'UTC')::date then day_requests else 0 end,'limit',8000,'combinedHardLimit',9900,'appUsed',coalesce((select b.daily_hits from everpath_limits.provider_budget b where b.id and b.utc_day=(now() at time zone 'UTC')::date),0),'combinedUsed',(case when budget_day=(now() at time zone 'UTC')::date then day_requests else 0 end)+coalesce((select b.daily_hits from everpath_limits.provider_budget b where b.id and b.utc_day=(now() at time zone 'UTC')::date),0),'day',(now() at time zone 'UTC')::date) from forever.quest_job_control),
 'storage',jsonb_build_object('bytes',pg_database_size(current_database()),'safetyLimit',367001600),
 'domains',(select jsonb_agg(to_jsonb(d)-'ord' order by ord) from domains d),
 'routes',(select jsonb_agg(to_jsonb(r) order by route) from route_counts r),
 'questDeferred',(select count(*) from forever.quests q join forever.quest_sync_state s using(quest_id) where q.status='indexed' and (s.last_http=404 or s.attempts>=3)),
 'gatheringSaved',(select count(*) from forever.provider_sync_queue where path like 'gathering/%' and params ? 'zone' and state='saved'),
 'questIdsWithoutData',(select case when coalesce(data->>'questIdsWithoutData','') ~ '^[0-9]{1,9}$' then (data->>'questIdsWithoutData')::bigint else null end from meta))
$function$;
