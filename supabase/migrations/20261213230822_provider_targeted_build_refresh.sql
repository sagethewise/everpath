create table forever.provider_delta_targets(
 build text not null references forever.provider_build_history(build),
 source_type text not null, source_id bigint not null, change_kind text not null,
 target_path text not null, action text not null check(action in ('refresh','review-removal')),
 source_job_id bigint not null references forever.provider_sync_queue(job_id),
 discovered_at timestamptz not null default now(),
 primary key(build,source_type,source_id,target_path)
);
alter table forever.provider_delta_targets enable row level security;
revoke all on forever.provider_delta_targets from public,anon,authenticated;
grant select,insert,update on forever.provider_delta_targets to service_role;
create function forever.provider_plan_delta(p_job bigint) returns integer language plpgsql security invoker set search_path='' as $$
declare b text; t text; d jsonb; n integer;begin
 select split_part(q.path,'/',2),q.params->>'type',p.payload into b,t,d from forever.provider_sync_queue q join forever.provider_payloads p using(job_id)
 where q.job_id=p_job and q.family='builds/{build}' and p.meta->>'coverageStatus' in ('page-saved','terminal-page');
 if b is null or b is distinct from (select build from forever.provider_build_history order by last_seen_at desc limit 1) or jsonb_typeof(d->'changes') is distinct from 'array' then return 0;end if;
 with rows as (
 select x->>'type' as typ,(x->>'id')::bigint as src,x->>'change' as change_kind,lower(x->>'class') as cls,x->>'spellId' as spell
 from jsonb_array_elements(d->'changes') x where x->>'type'=t and x->>'id' ~ '^[1-9][0-9]{0,9}$' and x->>'change' in ('added','changed','removed')
 ), targets as (
 select typ,src,change_kind,case typ when 'item' then 'items/'||src when 'spell' then 'spells/'||src when 'set' then 'itemsets/'||src else 'classes/'||cls end as path,
 case when change_kind='removed' and typ in ('item','spell','set') then 'review-removal' else 'refresh' end as action from rows where typ in ('item','spell','set') or typ in ('ability','talent') and cls in ('druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior')
 union all
 select typ,src,change_kind,'spells/'||spell,case when change_kind='removed' then 'review-removal' else 'refresh' end from rows where typ='talent' and spell ~ '^[1-9][0-9]{0,9}$'
 )
 insert into forever.provider_delta_targets(build,source_type,source_id,change_kind,target_path,action,source_job_id)
 select distinct on (typ,src,path) b,typ,src,change_kind,path,action,p_job from targets order by typ,src,path on conflict do nothing;
 get diagnostics n=row_count;
 -- Re-fetch only changed/added IDs, not entire catalogues. Reused snapshots on the current build remain valid.
 insert into forever.provider_sync_queue(path,params,family,mode,priority)
 select distinct target_path,'{}'::jsonb,case split_part(target_path,'/',1) when 'classes' then 'classes/{name}' when 'itemsets' then 'itemsets/{id}' when 'spells' then 'spells/{id}' else 'items/{id}' end,'detail',42
 from forever.provider_delta_targets where build=b and source_job_id=p_job and action='refresh'
 on conflict(path,params) do update set state='queued',reused_source=null,next_attempt_at=now(),priority=least(forever.provider_sync_queue.priority,excluded.priority),attempts=0,last_error=null
 where forever.provider_sync_queue.state='saved'
 and not exists(select 1 from forever.provider_payloads p where p.job_id=forever.provider_sync_queue.job_id and p.build=b)
 and not (forever.provider_sync_queue.reused_source='spell_discovery' and exists(select 1 from forever.spell_discovery s where 'spells/'||s.spell_id::text=excluded.path and s.status='fetched' and s.game_build=b))
 and not (forever.provider_sync_queue.reused_source='source_snapshots' and exists(select 1 from forever.source_snapshots s where s.endpoint=excluded.path and s.review_status='verified' and trim(both '"' from s.game_build)=b));
 return n;
end $$;
create function forever.provider_plan_delta_trigger() returns trigger language plpgsql security invoker set search_path='' as $$
begin perform forever.provider_plan_delta(new.job_id);return new;end $$;
create trigger provider_plan_delta_trigger after insert or update on forever.provider_payloads for each row execute function forever.provider_plan_delta_trigger();
revoke all on function forever.provider_plan_delta(bigint),forever.provider_plan_delta_trigger() from public,anon,authenticated;
grant execute on function forever.provider_plan_delta(bigint),forever.provider_plan_delta_trigger() to service_role;
select forever.provider_plan_delta(q.job_id) from forever.provider_sync_queue q join forever.provider_payloads p using(job_id) where q.path='builds/1.60.1.71346' and q.state='saved';
