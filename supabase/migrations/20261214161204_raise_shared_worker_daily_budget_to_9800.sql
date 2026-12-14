-- Raise only the locally enforced shared worker budget; retain provider backoff.
do $budget$
declare f record; d text; changed integer:=0;
begin
 for f in select p.oid,n.nspname,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where (n.nspname,p.proname) in (('forever','sync_orchestrator_tick'),('public','everpath_quest_job_reserve'),('public','everpath_provider_sync_reserve'),('public','everpath_sync_progress')) loop
  d:=pg_get_functiondef(f.oid);
  if f.proname='everpath_sync_progress' then
   if strpos(d,'''limit'',5000')=0 then raise exception 'Unexpected progress limit definition';end if;
   d:=replace(d,'''limit'',5000','''limit'',9800');
  else
   if strpos(d,'day_requests>=5000')=0 then raise exception 'Unexpected reserve limit definition: %',f.proname;end if;
   d:=replace(d,'day_requests>=5000','day_requests>=9800');
  end if;
  execute d;
  changed:=changed+1;
 end loop;
 if changed<>4 then raise exception 'Expected four budget functions, found %',changed;end if;
end $budget$;
-- Release only an explicitly local-quota wait. Do not clear provider 402/429
-- backoff, reset the counter, or interrupt a leased batch.
do $resume$
declare q forever.quest_job_control%rowtype; p forever.provider_sync_control%rowtype;
begin
 select * into q from forever.quest_job_control where singleton for update;
 select * into p from forever.provider_sync_control where singleton for update;
 if q.budget_day=(now() at time zone 'UTC')::date and q.day_requests>=5000 and q.day_requests<9800 and p.status='quota-wait' and p.last_error='Safety limit: quota' and not p.claimed and coalesce(p.lease_until,'-infinity'::timestamptz)<=now() then
  update forever.provider_sync_control set status='running',next_tick_at=now(),last_error=null,updated_at=now() where singleton;
 end if;
end $resume$;
