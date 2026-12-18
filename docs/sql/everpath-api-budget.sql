create table if not exists everpath_limits.api_budget (
 scope text primary key check(scope in ('production','preview')),
 recent timestamptz[] not null check(cardinality(recent)<=600)
);
alter table everpath_limits.api_budget enable row level security;
revoke all on everpath_limits.api_budget from public,anon,authenticated;
grant select,insert,update on everpath_limits.api_budget to service_role;
create or replace function public.everpath_consume_api_budget(p_scope text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare t timestamptz; stamps timestamptz[]; cap integer;
begin
 if p_scope is null or p_scope not in ('production','preview') then return false; end if;
 cap:=case when p_scope='production' then 600 else 120 end;
 insert into everpath_limits.api_budget(scope,recent) values(p_scope,array[]::timestamptz[]) on conflict(scope) do nothing;
 select recent into stamps from everpath_limits.api_budget where scope=p_scope for update;
 t:=clock_timestamp();
 select coalesce(array_agg(s order by s),array[]::timestamptz[]) into stamps from unnest(stamps) s where s>t-interval '60 seconds';
 if cardinality(stamps)>=cap then return false; end if;
 update everpath_limits.api_budget set recent=array_append(stamps,t) where scope=p_scope;
 return true;
end $$;
revoke all on function public.everpath_consume_api_budget(text) from public,anon,authenticated;
grant execute on function public.everpath_consume_api_budget(text) to service_role;
