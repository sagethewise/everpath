CREATE OR REPLACE FUNCTION public.everpath_provider_sync_reserve(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare j forever.provider_sync_control%rowtype;q forever.quest_job_control%rowtype;today date:=(now() at time zone 'UTC')::date;begin
 select * into q from forever.quest_job_control where singleton for update;
 select * into j from forever.provider_sync_control where singleton for update;
 if not j.claimed or j.lease_until<=now() or j.token_hash is distinct from encode(extensions.digest(p_token,'sha256'),'hex') then return jsonb_build_object('allowed',false,'reason','lease');end if;
 if pg_database_size(current_database())>=367001600 then return jsonb_build_object('allowed',false,'reason','capacity');end if;
 if q.budget_day<>today then q.budget_day:=today;q.day_requests:=0;end if;
 if q.day_requests>=8000 or q.day_requests+coalesce((select b.daily_hits from everpath_limits.provider_budget b where b.id and b.utc_day=(now() at time zone 'UTC')::date),0)>=9900 then return jsonb_build_object('allowed',false,'reason','quota');end if;
 update forever.quest_job_control set budget_day=today,day_requests=q.day_requests+1,updated_at=now() where singleton;
 update forever.provider_sync_control set total_requests=total_requests+1,updated_at=now() where singleton;
 return jsonb_build_object('allowed',true);
end $function$;

CREATE OR REPLACE FUNCTION public.everpath_quest_job_reserve(p_token text)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare job forever.quest_job_control%rowtype;today date:=(now() at time zone 'UTC')::date;begin
 select * into job from forever.quest_job_control where singleton for update;
 if job.status<>'running' or not job.claimed or job.lease_until<=now() or job.token_hash is distinct from encode(extensions.digest(p_token,'sha256'),'hex') then return false;end if;
 if job.budget_day<>today then job.budget_day:=today;job.day_requests:=0;end if;
 if job.day_requests>=8000 or job.day_requests+coalesce((select b.daily_hits from everpath_limits.provider_budget b where b.id and b.utc_day=(now() at time zone 'UTC')::date),0)>=9900 then return false;end if;
 update forever.quest_job_control set budget_day=today,day_requests=job.day_requests+1,total_requests=total_requests+1,updated_at=now() where singleton;return true;
end $function$;

CREATE OR REPLACE FUNCTION public.everpath_consume_provider_budget()
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare t timestamptz; d date; old_day date; hits integer; stamps timestamptz[]; worker forever.quest_job_control%rowtype; worker_hits integer;
begin
 -- The shared worker row serializes application and worker quota reservations.
 select * into worker from forever.quest_job_control where singleton for update;
 if not found then return false; end if;
 insert into everpath_limits.provider_budget(id,utc_day,daily_hits,recent)
 values(true,(clock_timestamp() at time zone 'UTC')::date,0,array[]::timestamptz[]) on conflict(id) do nothing;
 select utc_day,daily_hits,recent into old_day,hits,stamps from everpath_limits.provider_budget where id=true for update;
 t:=clock_timestamp(); d:=(t at time zone 'UTC')::date;
 if old_day<>d then hits:=0; end if;
 select coalesce(array_agg(s order by s),array[]::timestamptz[]) into stamps from unnest(stamps) s where s>t-interval '60 seconds';
 worker_hits:=case when worker.budget_day=d then worker.day_requests else 0 end;
 if hits>=4500 or worker_hits+hits>=9900 or cardinality(stamps)>=25 then return false; end if;
 update everpath_limits.provider_budget set utc_day=d,daily_hits=hits+1,recent=array_append(stamps,t) where id=true;
 return true;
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
  if p.status in ('completed','completed-with-deferred') and exists(select 1 from forever.provider_sync_queue where state='queued') then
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

CREATE OR REPLACE FUNCTION forever.plan_catalog_refresh()
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare q forever.quest_job_control%rowtype;p forever.provider_sync_control%rowtype;m jsonb;seen timestamptz;entry record;expected bigint;local_total bigint;pages integer;changed integer:=0;prior_pages jsonb;
begin
 select * into q from forever.quest_job_control where singleton for update;
 select * into p from forever.provider_sync_control where singleton for update;
 if coalesce(q.lease_until,'-infinity'::timestamptz)>now() or coalesce(p.lease_until,'-infinity'::timestamptz)>now() or pg_database_size(current_database())>=367001600 or (((case when q.budget_day=(now() at time zone 'UTC')::date then q.day_requests else 0 end)>=8000 or (case when q.budget_day=(now() at time zone 'UTC')::date then q.day_requests else 0 end)+coalesce((select b.daily_hits from everpath_limits.provider_budget b where b.id and b.utc_day=(now() at time zone 'UTC')::date),0)>=9900)) or (q.status='quota-wait' and q.next_tick_at>now()) or (p.status='quota-wait' and p.next_tick_at>now()) then return 0;end if;
 select a.payload,a.fetched_at into m,seen from forever.provider_payloads a join forever.provider_sync_queue b using(job_id) where b.path='meta' and b.params='{}'::jsonb and b.state='saved';
 if seen is null then return 0;end if;
 for entry in select * from (values ('quests','quests'),('vendors','vendors'),('articles','articles'),('items','items'),('spells','spells'),('dungeons','dungeons'),('itemsets','itemSets'),('creatures','creatures')) v(domain,meta_key) loop
  if coalesce(m->>entry.meta_key,'') !~ '^[0-9]{1,9}$' then continue;end if;
  expected:=(m->>entry.meta_key)::bigint;
  if exists(select 1 from forever.catalog_refresh_events e where e.domain=entry.domain and e.meta_seen_at=seen) then continue;end if;
  if entry.domain='quests' then
   if q.status not in ('completed','completed-with-deferred') or not q.catalog_complete then continue;end if;
   select coalesce(max(provider_total),0) into local_total from forever.quest_sync_pages;
   if local_total=0 or expected=local_total then continue;end if;
   select coalesce(jsonb_agg(to_jsonb(s) order by page_offset),'[]') into prior_pages from forever.quest_sync_pages s;
   -- Archive the old scan ledger; preserve all quest rows, details, chains and counters.
   insert into forever.catalog_refresh_events(domain,meta_seen_at,expected_total,previous_total,queued_pages,reason,previous_quest_pages) values(entry.domain,seen,expected,local_total,ceil(expected/100.0)::integer,'source-count-changed',prior_pages);
   delete from forever.quest_sync_pages;
   update forever.quest_job_control set catalog_complete=false,status='running',next_tick_at=now(),last_error=null,updated_at=now() where singleton;
   changed:=changed+1;
  else
   if p.status in ('failed','stopped') then continue;end if;
   -- Never interrupt a first scan or requeue a list with pending/blocked pages.
   if exists(select 1 from forever.provider_sync_queue b where b.path=entry.domain and b.mode='list' and not b.params ? 'zone' and b.state<>'saved') then continue;end if;
   select max((a.meta#>>'{pagination,total}')::bigint) into local_total from forever.provider_payloads a join forever.provider_sync_queue b using(job_id) where b.path=entry.domain and b.mode='list' and b.params->>'offset'='0' and not b.params ? 'zone' and b.state='saved' and coalesce(a.meta#>>'{pagination,total}','')~'^[0-9]{1,9}$';
   if local_total is null or expected=local_total then continue;end if;
   -- Snapshot fingerprints before any list page gets replaced.
   update forever.provider_entity_index i set catalog_fingerprint=encode(extensions.digest((a.payload->i.list_ordinal)::text,'sha256'),'hex')
   from forever.provider_payloads a join forever.provider_sync_queue b using(job_id)
   where i.domain=entry.domain and i.catalog_fingerprint is null and i.list_job_id=a.job_id and b.path=entry.domain and b.mode='list' and not b.params ? 'zone' and jsonb_typeof(a.payload)='array' and jsonb_typeof(a.payload->i.list_ordinal)='object';
   update forever.provider_sync_queue b set state='queued',refresh_required=true,priority=least(priority,10),attempts=0,last_http=null,last_error=null,next_attempt_at=now() where b.path=entry.domain and b.mode='list' and not b.params ? 'zone' and b.state='saved';
   get diagnostics pages=row_count;
   if pages>0 then
    insert into forever.catalog_refresh_events(domain,meta_seen_at,expected_total,previous_total,queued_pages,reason) values(entry.domain,seen,expected,local_total,pages,'source-count-changed');
    changed:=changed+1;
   end if;
  end if;
 end loop;
 return changed;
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
 select family,count(*) as total,count(*) filter(where state='saved') as saved,count(*) filter(where state='queued') as pending,count(*) filter(where state='blocked') as blocked,count(*) filter(where state='deferred') as deferred,count(*) filter(where reused_source is not null and state='saved') as reused from forever.provider_sync_queue group by family
), route_counts as (
 select r.route,r.owner,coalesce(q.total,0) as total,coalesce(q.saved,0) as saved,coalesce(q.pending,0) as pending,coalesce(q.blocked,0) as blocked,coalesce(q.deferred,0) as deferred,coalesce(q.reused,0) as reused from forever.provider_endpoint_registry r left join queue_counts q on q.family=r.route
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
