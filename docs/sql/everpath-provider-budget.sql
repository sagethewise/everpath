create schema if not exists everpath_limits;
revoke all on schema everpath_limits from public, anon, authenticated;
grant usage on schema everpath_limits to service_role;
create table if not exists everpath_limits.provider_budget (
 id boolean primary key default true check(id),
 utc_day date not null,
 daily_hits integer not null check(daily_hits between 0 and 4500),
 recent timestamptz[] not null check(cardinality(recent)<=25)
);
alter table everpath_limits.provider_budget enable row level security;
revoke all on everpath_limits.provider_budget from public,anon,authenticated;
grant select,insert,update on everpath_limits.provider_budget to service_role;
create or replace function public.everpath_consume_provider_budget()
returns boolean language plpgsql security invoker set search_path='' as $$
declare t timestamptz; d date; old_day date; hits integer; stamps timestamptz[];
begin
 insert into everpath_limits.provider_budget(id,utc_day,daily_hits,recent)
 values(true,(clock_timestamp() at time zone 'UTC')::date,0,array[]::timestamptz[]) on conflict(id) do nothing;
 select utc_day,daily_hits,recent into old_day,hits,stamps from everpath_limits.provider_budget where id=true for update;
 t:=clock_timestamp(); d:=(t at time zone 'UTC')::date;
 if old_day<>d then hits:=0; end if;
 select coalesce(array_agg(s order by s),array[]::timestamptz[]) into stamps from unnest(stamps) s where s>t-interval '60 seconds';
 if hits>=4500 or cardinality(stamps)>=25 then return false; end if;
 update everpath_limits.provider_budget set utc_day=d,daily_hits=hits+1,recent=array_append(stamps,t) where id=true;
 return true;
end $$;
revoke all on function public.everpath_consume_provider_budget() from public,anon,authenticated;
grant execute on function public.everpath_consume_provider_budget() to service_role;
