create table forever.sync_orchestrator (
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default true,
 last_worker text check(last_worker in ('quest','provider')),
 last_dispatch_at timestamptz,
 last_checked_at timestamptz,
 dispatch_count bigint not null default 0,
 state text not null default 'ready',
 updated_at timestamptz not null default now()
);
insert into forever.sync_orchestrator(singleton) values(true);
alter table forever.sync_orchestrator enable row level security;
revoke all on forever.sync_orchestrator from public,anon,authenticated,service_role;
grant select on forever.sync_orchestrator to service_role;

create function forever.sync_orchestrator_tick() returns void
language plpgsql security invoker set search_path='' as $$
declare q forever.quest_job_control%rowtype; p forever.provider_sync_control%rowtype; o forever.sync_orchestrator%rowtype; qe boolean; pe boolean; picked text; reason text;
begin
 -- Same lock order as the workers, so one manager dispatch cannot race their claims.
 select * into q from forever.quest_job_control where singleton for update;
 select * into p from forever.provider_sync_control where singleton for update;
 select * into o from forever.sync_orchestrator where singleton for update;
 if not o.enabled then reason:='paused';
 elsif coalesce(q.lease_until,'-infinity'::timestamptz)>now() or coalesce(p.lease_until,'-infinity'::timestamptz)>now() then reason:='worker-active';
 elsif pg_database_size(current_database())>=367001600 then reason:='capacity-wait';
 elsif q.budget_day=(now() at time zone 'UTC')::date and q.day_requests>=5000 then reason:='daily-budget-wait';
 elsif (q.status='quota-wait' and q.next_tick_at>now()) or (p.status='quota-wait' and p.next_tick_at>now()) then reason:='provider-quota-wait';
 elsif not exists(select 1 from vault.secrets where name='everpath_quest_sync_provider') then reason:='credential-missing';
 else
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
end $$;
revoke all on function forever.sync_orchestrator_tick() from public,anon,authenticated,service_role;

-- Preserve the daily metadata refresh; the manager handles dispatch instead of recreating a separate schedule.
create or replace function forever.provider_daily_build_check() returns void language plpgsql security invoker set search_path='' as $$
declare j forever.provider_sync_control%rowtype;q forever.quest_job_control%rowtype;begin
 select * into q from forever.quest_job_control where singleton for update;
 select * into j from forever.provider_sync_control where singleton for update;
 if j.status in ('stopped','failed','quota-wait','capacity-wait') or coalesce(j.lease_until,'-infinity'::timestamptz)>now() or coalesce(q.lease_until,'-infinity'::timestamptz)>now() then return;end if;
 if pg_database_size(current_database())>=367001600 then return;end if;
 if not exists(select 1 from forever.provider_sync_queue s join forever.provider_payloads p using(job_id) where s.path='meta' and s.state='saved' and p.fetched_at<now()-interval '24 hours') then return;end if;
 update forever.provider_sync_queue set state='queued',next_attempt_at=now(),attempts=0,priority=1 where path='meta' and params='{}'::jsonb and state='saved';
 if j.status in ('completed','completed-with-deferred') then update forever.provider_sync_control set status='running',next_tick_at=now(),updated_at=now() where singleton;end if;
end $$;
revoke all on function forever.provider_daily_build_check() from public,anon,authenticated,service_role;

select cron.unschedule(jobid) from cron.job where jobname in ('everpath-quest-full-sync','everpath-provider-full-sync');
select cron.schedule('everpath-sync-orchestrator','* * * * *','select forever.sync_orchestrator_tick();');

