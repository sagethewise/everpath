create table forever.provider_build_history(
 build text primary key check(build ~ '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$'),
 previous_observed_build text, first_seen_at timestamptz not null default now(), last_seen_at timestamptz not null default now(),
 meta jsonb not null, state text not null check(state in ('baseline','diff-queued','reviewed')) default 'baseline'
);
alter table forever.provider_build_history enable row level security;
revoke all on forever.provider_build_history from public,anon,authenticated;
grant select,insert,update on forever.provider_build_history to service_role;
insert into forever.provider_build_history(build,meta,first_seen_at,last_seen_at)
select p.build,p.payload,p.fetched_at,p.fetched_at from forever.provider_payloads p join forever.provider_sync_queue q using(job_id) where q.path='meta' and p.build ~ '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$' on conflict do nothing;
create function forever.provider_record_build() returns trigger language plpgsql security invoker set search_path='' as $$
declare previous text;begin
 if not exists(select 1 from forever.provider_sync_queue q where q.job_id=new.job_id and q.path='meta' and q.params='{}'::jsonb) or new.build is null or new.build !~ '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$' then return new;end if;
 select build into previous from forever.provider_build_history order by last_seen_at desc limit 1;
 insert into forever.provider_build_history(build,previous_observed_build,meta,state) values(new.build,previous,new.payload,case when previous is null then 'baseline' else 'diff-queued' end)
 on conflict(build) do update set last_seen_at=now(),meta=excluded.meta;
 if previous is not null and previous<>new.build then
 insert into forever.provider_sync_queue(path,params,family,mode,priority)
 select 'builds/'||new.build,jsonb_build_object('type',t,'limit',100,'offset',0),'builds/{build}','page',2 from unnest(array['ability','talent','spell','item','set']) t
 on conflict(path,params) do nothing;
 end if;
 return new;
end $$;
create trigger provider_record_build after insert or update on forever.provider_payloads for each row execute function forever.provider_record_build();
create function forever.provider_daily_build_check() returns void language plpgsql security invoker set search_path='' as $$
declare j forever.provider_sync_control%rowtype;q forever.quest_job_control%rowtype;begin
 select * into q from forever.quest_job_control where singleton for update;
 select * into j from forever.provider_sync_control where singleton for update;
 if j.status in ('stopped','failed','quota-wait','capacity-wait') or coalesce(j.lease_until,'-infinity'::timestamptz)>now() or coalesce(q.lease_until,'-infinity'::timestamptz)>now() then return;end if;
 if pg_database_size(current_database())>=367001600 then return;end if;
 if not exists(select 1 from forever.provider_sync_queue s join forever.provider_payloads p using(job_id) where s.path='meta' and s.state='saved' and p.fetched_at<now()-interval '24 hours') then return;end if;
 update forever.provider_sync_queue set state='queued',next_attempt_at=now(),attempts=0,priority=1 where path='meta' and params='{}'::jsonb and state='saved';
 if j.status in ('completed','completed-with-deferred') then update forever.provider_sync_control set status='running',next_tick_at=now(),updated_at=now() where singleton;end if;
 if not exists(select 1 from cron.job where jobname='everpath-provider-full-sync') then perform cron.schedule('everpath-provider-full-sync','2-59/4 * * * *','select forever.provider_sync_tick();');end if;
end $$;
revoke all on function forever.provider_record_build(),forever.provider_daily_build_check() from public,anon,authenticated;
grant execute on function forever.provider_record_build() to service_role;
revoke all on function forever.provider_daily_build_check() from service_role;
select cron.schedule('everpath-build-monitor','17 * * * *','select forever.provider_daily_build_check();');
-- Prioritize first build catalogue and source change metadata before bulk detail reads.
update forever.provider_sync_queue set priority=2 where path='builds' and state='queued';

