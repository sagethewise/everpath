create schema if not exists addon_data;
revoke all on schema addon_data from public,anon,authenticated;
grant usage on schema addon_data to service_role;
create table addon_data.observations (
 addon text not null check(addon in ('explorer','gathering','flight')),
 dataset_hash text not null check(dataset_hash ~ '^[a-f0-9]{64}$'),
 record_id bigint not null check(record_id>0),
 kind text not null,
 observed_at bigint not null check(observed_at>0 and observed_at<4102444800),
 client_build text not null check(client_build ~ '^[0-9]{4,12}$'),
 addon_version text not null check(addon_version ~ '^[0-9]+[.][0-9]+[.][0-9]+$'),
 schema_version integer not null check(schema_version=1),
 quality text not null check(quality in ('observed','needs_review')),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=300000),
 payload_hash text not null check(payload_hash ~ '^[a-f0-9]{64}$'),
 imported_at timestamptz not null default now(),
 primary key(addon,dataset_hash,record_id,payload_hash),
 check((addon='explorer' and kind='npc_observation') or (addon='gathering' and kind='gathering') or (addon='flight' and kind in ('flight_master_snapshot','transport_journey'))),
 check(kind<>'transport_journey' or quality='needs_review'),
 check(not (payload ?| array['profile','profiles','playerGUID','characterGUID','datasetID'])),
 check(payload->>'id'=record_id::text and payload->>'kind'=kind and payload->>'clientBuild'=client_build and payload->>'observedAt'=observed_at::text)
);
alter table addon_data.observations enable row level security;
revoke all on addon_data.observations from public,anon,authenticated;
grant select,insert on addon_data.observations to service_role;
create index addon_observations_lookup_idx on addon_data.observations(addon,kind,client_build,observed_at desc);
create function public.everpath_import_addon_batch(p_rows jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare n integer; inserted integer;
begin
 if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Expected array'; end if;
 n:=jsonb_array_length(p_rows);
 if n<1 or n>100 or octet_length(p_rows::text)>1500000 then raise exception 'Invalid batch size'; end if;
 insert into addon_data.observations(addon,dataset_hash,record_id,kind,observed_at,client_build,addon_version,schema_version,quality,payload,payload_hash)
 select r.addon,r.dataset_hash,r.record_id,r.kind,r.observed_at,r.client_build,r.addon_version,r.schema_version,r.quality,r.payload,r.payload_hash
 from jsonb_to_recordset(p_rows) as r(addon text,dataset_hash text,record_id bigint,kind text,observed_at bigint,client_build text,addon_version text,schema_version integer,quality text,payload jsonb,payload_hash text)
 on conflict do nothing;
 get diagnostics inserted=row_count;
 return jsonb_build_object('received',n,'inserted',inserted,'duplicates',n-inserted);
end $$;
revoke all on function public.everpath_import_addon_batch(jsonb) from public,anon,authenticated;
grant execute on function public.everpath_import_addon_batch(jsonb) to service_role;
