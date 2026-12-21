create function forever.provider_archive_review_state() returns trigger language plpgsql security invoker set search_path='' as $$
declare s text;begin
 if new.state='saved' and new.reused_source is null then
  select meta->>'coverageStatus' into s from forever.provider_payloads where job_id=new.job_id;
  if s in ('schema-unverified','identity-unverified','pagination-mismatch') then new.state:='blocked';new.last_error:='Source schema review required: '||s;end if;
 end if;
 return new;
end $$;
create trigger provider_archive_review_state before update of state on forever.provider_sync_queue for each row execute function forever.provider_archive_review_state();
update forever.provider_sync_queue q set state='blocked',last_error='Source schema review required: '||(p.meta->>'coverageStatus') from forever.provider_payloads p where p.job_id=q.job_id and q.state='saved' and p.meta->>'coverageStatus' in ('schema-unverified','identity-unverified','pagination-mismatch');
create view forever.provider_coverage with (security_invoker=true) as
select r.route,r.domain,r.owner,r.detail_scope,count(q.job_id) as queued_requests,count(q.job_id) filter(where q.state='saved') as saved_requests,count(q.job_id) filter(where q.state='saved' and q.reused_source is not null) as reused_requests,count(q.job_id) filter(where q.state='queued') as pending_requests,count(q.job_id) filter(where q.state='blocked') as blocked_requests,count(q.job_id) filter(where q.state='deferred') as deferred_requests,coalesce(sum(pg_column_size(p.payload)),0) as payload_bytes,max(p.fetched_at) as last_saved_at
from forever.provider_endpoint_registry r left join forever.provider_sync_queue q on q.family=r.route left join forever.provider_payloads p using(job_id) group by r.route,r.domain,r.owner,r.detail_scope;
revoke all on forever.provider_coverage from public,anon,authenticated;
grant select on forever.provider_coverage to service_role;
revoke all on function forever.provider_archive_review_state() from public,anon,authenticated;
grant execute on function forever.provider_archive_review_state() to service_role;
comment on view forever.provider_coverage is 'Request coverage, not proof of complete gameplay data. Quest worker is separately tracked by everpath_quest_catalog_progress().';
