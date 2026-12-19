create table forever.travel_observations (
 source_id text not null references forever.travel_sources(source_id),
 observation_kind text not null check(observation_kind in ('flight-master','flight-route','teleport','mage-portal')),
 observation_key text not null check(length(observation_key) between 1 and 300),
 build text not null check(build ~ '^1[.]60[.]1[.][0-9]+$'),
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 primary key(source_id,observation_kind,observation_key)
);
alter table forever.travel_observations enable row level security;
revoke all on forever.travel_observations from public,anon,authenticated;
grant select,insert,update,delete on forever.travel_observations to service_role;
