-- Account-owned snapshots, independent of Forever's public reference catalogue.
create table public.forever_character_snapshots (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 profile_id text not null,
 payload jsonb not null,
 revision integer not null default 1 check (revision > 0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key (user_id, profile_id),
 constraint forever_character_profile_format check (
   char_length(profile_id) between 7 and 458
   and (profile_id like 'named:%' or profile_id like 'journey:everpath:journey:v1:%')
 ),
 constraint forever_character_snapshot_format check ((
   jsonb_typeof(payload) = 'object'
   and payload -> 'version' = '1'::jsonb
   and payload ->> 'profile' = profile_id
   and jsonb_typeof(payload->'quests') = 'object'
   and jsonb_typeof(payload->'skills') = 'object'
   and jsonb_typeof(payload->'abilities') = 'array'
   and payload - array['version','profile','quests','skills','abilities'] = '{}'::jsonb
   and octet_length(payload::text) <= 1500000
 ) is true)
);
alter table public.forever_character_snapshots enable row level security;
revoke all on public.forever_character_snapshots from public, anon, authenticated;
grant select, delete on public.forever_character_snapshots to authenticated;
grant insert (profile_id,payload) on public.forever_character_snapshots to authenticated;
grant update (payload,revision) on public.forever_character_snapshots to authenticated;
create policy character_snapshot_read on public.forever_character_snapshots
 for select to authenticated using ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create policy character_snapshot_create on public.forever_character_snapshots
 for insert to authenticated with check ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create policy character_snapshot_update on public.forever_character_snapshots
 for update to authenticated
 using ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false')
 with check ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create policy character_snapshot_delete on public.forever_character_snapshots
 for delete to authenticated using ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create function public.forever_character_snapshot_revision() returns trigger
 language plpgsql security invoker set search_path='' as $$
 begin
  if new.revision <> old.revision + 1 then raise exception 'revision must advance by one' using errcode='23514'; end if;
  new.updated_at := statement_timestamp();
  return new;
 end;
 $$;
revoke all on function public.forever_character_snapshot_revision() from public, anon, authenticated;
create trigger forever_character_snapshot_revision before update on public.forever_character_snapshots
 for each row execute function public.forever_character_snapshot_revision();
