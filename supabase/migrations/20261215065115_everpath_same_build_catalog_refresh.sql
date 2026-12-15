create table forever.catalog_refresh_events(
 domain text not null,meta_seen_at timestamptz not null,expected_total bigint not null,previous_total bigint not null,
 queued_pages integer not null default 0,reason text not null,created_at timestamptz not null default now(),
 previous_quest_pages jsonb,primary key(domain,meta_seen_at)
);
alter table forever.catalog_refresh_events enable row level security;
revoke all on forever.catalog_refresh_events from public,anon,authenticated,service_role;
grant select on forever.catalog_refresh_events to service_role;
alter table forever.provider_entity_index add column catalog_fingerprint text;
alter table forever.provider_sync_queue add column refresh_required boolean not null default false;
-- Fingerprints are per identity, not per page: shifting offsets do not create false changes.
create function forever.capture_catalog_fingerprint() returns trigger language plpgsql security invoker set search_path='' as $$
declare row_data jsonb; fingerprint text; old_hash text;
begin
 if new.domain not in ('items','spells','creatures','vendors','dungeons','itemsets','articles') then return new;end if;
 select p.payload->new.list_ordinal into row_data from forever.provider_payloads p join forever.provider_sync_queue q using(job_id) where p.job_id=new.list_job_id and q.path=new.domain and q.mode='list' and not q.params ? 'zone' and jsonb_typeof(p.payload)='array';
 if row_data is null or jsonb_typeof(row_data)<>'object' then return new;end if;
 if new.domain='articles' then
  if row_data->>'slug' is distinct from new.entity_key then return new;end if;
 elsif coalesce(row_data->>'id',row_data->>'itemId',row_data->>'spellId',row_data->>'creatureId',row_data->>'npcId',row_data->>'mapId',row_data->>'setId') is distinct from new.entity_key then return new;
 end if;
 fingerprint:=encode(extensions.digest(row_data::text,'sha256'),'hex');
 if tg_op='UPDATE' then old_hash:=old.catalog_fingerprint;end if;
 new.catalog_fingerprint:=fingerprint;
 if old_hash is not null and old_hash<>fingerprint and new.detail_job_id is not null then
  update forever.provider_sync_queue set state='queued',refresh_required=true,reused_source=null,attempts=0,next_attempt_at=now(),priority=least(priority,35),last_error=null,last_http=null where job_id=new.detail_job_id and state='saved';
 end if;
 return new;
end $$;
revoke all on function forever.capture_catalog_fingerprint() from public,anon,authenticated;
create trigger provider_catalog_fingerprint before insert or update of list_job_id,list_ordinal,last_seen_at on forever.provider_entity_index for each row execute function forever.capture_catalog_fingerprint();
-- Preserve existing details while a changed quest is awaiting its replacement.
do $patch$
declare d text;
begin
 select pg_get_functiondef('public.everpath_stage_quest_catalog(integer,integer,text,jsonb,jsonb)'::regprocedure) into d;
 if strpos(d,'case when forever.quests.detail is null then ''indexed'' else forever.quests.status end')=0 then raise exception 'Unexpected quest catalog definition';end if;
 d:=replace(d,'case when forever.quests.detail is null then ''indexed'' else forever.quests.status end',
 'case when forever.quests.detail is null or (forever.quests.catalog is not null and forever.quests.catalog is distinct from excluded.catalog and forever.quests.status in (''detailed'',''not_implemented'')) then ''indexed'' else forever.quests.status end');
 execute d;
 select pg_get_functiondef('public.everpath_read_quest(bigint)'::regprocedure) into d;
 d:=replace(d,'q.status=''detailed'' and q.detail is not null','(q.status=''detailed'' or (q.status=''indexed'' and q.detailed_at is not null and coalesce(q.detail->>''notImplemented'',''false'')<>''true'')) and q.detail is not null');
 execute d;
 select pg_get_functiondef('public.everpath_provider_sync_next(text)'::regprocedure) into d;
 d:=replace(d,'q.state=''queued'' and q.family=', 'q.state=''queued'' and not q.refresh_required and q.family=');
 execute d;
 select pg_get_functiondef('public.everpath_provider_sync_stage(text,bigint,jsonb,jsonb,text,jsonb,jsonb)'::regprocedure) into d;
 d:=replace(d,'set state=''saved'',saved_at=now(),last_error=null,last_http=null','set state=''saved'',refresh_required=false,saved_at=now(),last_error=null,last_http=null');
 execute d;
 -- SQL three-valued logic previously prevented ordinary non-reused rows from refreshing.
 select pg_get_functiondef('forever.provider_plan_delta(bigint)'::regprocedure) into d;
 d:=replace(d,'forever.provider_sync_queue.reused_source=''spell_discovery''','coalesce(forever.provider_sync_queue.reused_source,'''')=''spell_discovery''');
 d:=replace(d,'forever.provider_sync_queue.reused_source=''source_snapshots''','coalesce(forever.provider_sync_queue.reused_source,'''')=''source_snapshots''');
 execute d;
end $patch$;
create function forever.plan_catalog_refresh() returns integer language plpgsql security invoker set search_path='' as $$
declare q forever.quest_job_control%rowtype;p forever.provider_sync_control%rowtype;m jsonb;seen timestamptz;entry record;expected bigint;local_total bigint;pages integer;changed integer:=0;prior_pages jsonb;
begin
 select * into q from forever.quest_job_control where singleton for update;
 select * into p from forever.provider_sync_control where singleton for update;
 if coalesce(q.lease_until,'-infinity'::timestamptz)>now() or coalesce(p.lease_until,'-infinity'::timestamptz)>now() or pg_database_size(current_database())>=367001600 or (q.budget_day=(now() at time zone 'UTC')::date and q.day_requests>=9800) or (q.status='quota-wait' and q.next_tick_at>now()) or (p.status='quota-wait' and p.next_tick_at>now()) then return 0;end if;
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
end $$;
revoke all on function forever.plan_catalog_refresh() from public,anon,authenticated,service_role;
-- Integrate with the existing idle-only manager, including its quota/lease checks.
do $manager$
declare d text;needle text:='  -- A daily build check or another approved discovery operation can add new provider jobs.';
begin
 select pg_get_functiondef('forever.sync_orchestrator_tick()'::regprocedure) into d;
 if strpos(d,needle)=0 then raise exception 'Unexpected orchestrator definition';end if;
 d:=replace(d,needle,'  perform forever.plan_catalog_refresh();'||chr(10)||'  select * into q from forever.quest_job_control where singleton;'||chr(10)||'  select * into p from forever.provider_sync_control where singleton;'||chr(10)||needle);
 execute d;
end $manager$;

