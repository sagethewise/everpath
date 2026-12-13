create table forever.provider_endpoint_registry (
 route text primary key, domain text not null, collection_mode text not null, detail_scope text not null, priority integer not null default 50, owner text not null default 'provider-worker', notes text not null default ''
);
create table forever.provider_sync_queue (
 job_id bigint generated always as identity primary key,
 path text not null check(path ~ '^[a-z0-9-]+(/[A-Za-z0-9._-]+)?$'),
 params jsonb not null default '{}'::jsonb check(jsonb_typeof(params)='object'),
 family text not null references forever.provider_endpoint_registry(route),
 mode text not null check(mode in ('list','page','detail','single')),
 priority integer not null default 50,
 state text not null default 'queued' check(state in ('queued','saved','deferred','blocked')),
 attempts integer not null default 0,
 next_attempt_at timestamptz not null default now(),
 last_http integer,
 last_error text,
 saved_at timestamptz,
 unique(path,params)
);
create index provider_sync_queue_ready_idx on forever.provider_sync_queue(priority,job_id) where state='queued';
create table forever.provider_payloads (
 job_id bigint primary key references forever.provider_sync_queue(job_id) on delete cascade,
 payload jsonb not null, meta jsonb not null default '{}'::jsonb,
 build text, fetched_at timestamptz not null default now(),
 content_hash text not null, review_status text not null default 'source-record'
);
create table forever.provider_entity_index (
 domain text not null, entity_key text not null, name text,
 list_job_id bigint references forever.provider_sync_queue(job_id),
 list_ordinal integer, detail_job_id bigint references forever.provider_sync_queue(job_id),
 last_seen_at timestamptz not null default now(),
 primary key(domain,entity_key)
);
create index provider_entities_name_idx on forever.provider_entity_index(domain,lower(name));
create table forever.provider_sync_control (
 singleton boolean primary key default true check(singleton),
 status text not null default 'ready' check(status in ('ready','running','retry-wait','quota-wait','capacity-wait','completed','completed-with-deferred','failed','stopped')),
 token_hash text, claimed boolean not null default false, lease_until timestamptz,
 next_tick_at timestamptz not null default now(), total_requests bigint not null default 0,batches bigint not null default 0,
 last_batch jsonb not null default '{}'::jsonb,last_error text,updated_at timestamptz not null default now()
);
insert into forever.provider_sync_control(singleton) values(true);
alter table forever.provider_endpoint_registry enable row level security;
alter table forever.provider_sync_queue enable row level security;
alter table forever.provider_payloads enable row level security;
alter table forever.provider_entity_index enable row level security;
alter table forever.provider_sync_control enable row level security;
revoke all on forever.provider_endpoint_registry,forever.provider_sync_queue,forever.provider_payloads,forever.provider_entity_index,forever.provider_sync_control from public,anon,authenticated;
grant select,insert,update,delete on forever.provider_endpoint_registry,forever.provider_sync_queue,forever.provider_payloads,forever.provider_entity_index,forever.provider_sync_control to service_role;
grant usage,select on sequence forever.provider_sync_queue_job_id_seq to service_role;
create function public.everpath_provider_sync_claim(p_token text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare j forever.provider_sync_control%rowtype;k text;begin
 if p_token is null or length(p_token)<>64 then return null;end if;
 select * into j from forever.provider_sync_control where singleton for update;
 if j.status not in ('ready','running','retry-wait','quota-wait','capacity-wait') or j.claimed or j.lease_until<=now() or j.token_hash is distinct from encode(extensions.digest(p_token,'sha256'),'hex') then return null;end if;
 select decrypted_secret into k from vault.decrypted_secrets where name='everpath_quest_sync_provider' limit 1;
 if k is null then return null;end if;
 update forever.provider_sync_control set claimed=true,status='running',updated_at=now() where singleton;
 return jsonb_build_object('providerKey',k);
end $$;
create function public.everpath_provider_sync_reserve(p_token text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare j forever.provider_sync_control%rowtype;q forever.quest_job_control%rowtype;today date:=(now() at time zone 'UTC')::date;begin
 select * into q from forever.quest_job_control where singleton for update;
 select * into j from forever.provider_sync_control where singleton for update;
 if not j.claimed or j.lease_until<=now() or j.token_hash is distinct from encode(extensions.digest(p_token,'sha256'),'hex') then return jsonb_build_object('allowed',false,'reason','lease');end if;
 if pg_database_size(current_database())>=367001600 then return jsonb_build_object('allowed',false,'reason','capacity');end if;
 if q.budget_day<>today then q.budget_day:=today;q.day_requests:=0;end if;
 if q.day_requests>=5000 then return jsonb_build_object('allowed',false,'reason','quota');end if;
 update forever.quest_job_control set budget_day=today,day_requests=q.day_requests+1,updated_at=now() where singleton;
 update forever.provider_sync_control set total_requests=total_requests+1,updated_at=now() where singleton;
 return jsonb_build_object('allowed',true);
end $$;
create function public.everpath_provider_sync_next(p_token text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare j forever.provider_sync_control%rowtype;r forever.provider_sync_queue%rowtype;begin
 select * into j from forever.provider_sync_control where singleton;
 if not j.claimed or j.lease_until<=now() or j.token_hash is distinct from encode(extensions.digest(p_token,'sha256'),'hex') then raise exception 'Invalid lease';end if;
 select * into r from forever.provider_sync_queue where state='queued' and next_attempt_at<=now() order by priority,job_id limit 1;
 if not found then return jsonb_build_object('job',null,'pending',(select count(*) from forever.provider_sync_queue where state='queued'),'deferred',(select count(*) from forever.provider_sync_queue where state in ('deferred','blocked')));end if;
 return jsonb_build_object('job',jsonb_build_object('id',r.job_id,'path',r.path,'params',r.params,'family',r.family,'mode',r.mode,'priority',r.priority));
end $$;
create function public.everpath_provider_sync_stage(p_token text,p_job bigint,p_payload jsonb,p_meta jsonb,p_build text,p_children jsonb,p_entities jsonb) returns boolean language plpgsql security invoker set search_path='' as $$
declare j forever.provider_sync_control%rowtype;r forever.provider_sync_queue%rowtype;begin
 select * into j from forever.provider_sync_control where singleton;
 if not j.claimed or j.lease_until<=now() or j.token_hash is distinct from encode(extensions.digest(p_token,'sha256'),'hex') then raise exception 'Invalid lease';end if;
 select * into r from forever.provider_sync_queue where job_id=p_job for update;
 if not found or r.state<>'queued' then return false;end if;
 if jsonb_typeof(p_payload) not in ('object','array') or pg_column_size(p_payload)>12000000 or jsonb_array_length(p_children)>1000 or jsonb_array_length(p_entities)>1000 then raise exception 'Invalid payload size or type';end if;
 insert into forever.provider_payloads(job_id,payload,meta,build,content_hash,review_status) values(p_job,p_payload,p_meta,p_build,encode(extensions.digest(p_payload::text,'sha256'),'hex'),case when r.path like 'articles%' or r.path='posts' then 'redistribution-review' else 'source-record' end) on conflict(job_id) do update set payload=excluded.payload,meta=excluded.meta,build=excluded.build,content_hash=excluded.content_hash,fetched_at=now(),review_status=excluded.review_status;
 insert into forever.provider_sync_queue(path,params,family,mode,priority) select c.path,coalesce(c.params,'{}'::jsonb),c.family,c.mode,c.priority from jsonb_to_recordset(p_children) c(path text,params jsonb,family text,mode text,priority integer) on conflict(path,params) do nothing;
 insert into forever.provider_entity_index(domain,entity_key,name,list_job_id,list_ordinal,detail_job_id)
 select distinct on (x.domain,x.key) x.domain,x.key,x.name,p_job,x.ordinal,d.job_id from jsonb_to_recordset(p_entities) x(domain text,key text,name text,ordinal integer,"detailPath" text,"detailParams" jsonb) left join forever.provider_sync_queue d on d.path=x."detailPath" and d.params=coalesce(x."detailParams",'{}'::jsonb) where x.key is not null order by x.domain,x.key,x.ordinal
 on conflict(domain,entity_key) do update set name=coalesce(excluded.name,forever.provider_entity_index.name),list_job_id=excluded.list_job_id,list_ordinal=excluded.list_ordinal,detail_job_id=coalesce(excluded.detail_job_id,forever.provider_entity_index.detail_job_id),last_seen_at=now();
 update forever.provider_sync_queue set state='saved',saved_at=now(),last_error=null,last_http=null where job_id=p_job;return true;
end $$;
create function public.everpath_provider_sync_defer(p_token text,p_job bigint,p_http integer,p_error text) returns void language plpgsql security invoker set search_path='' as $$
declare j forever.provider_sync_control%rowtype;begin
 select * into j from forever.provider_sync_control where singleton;
 if not j.claimed or j.lease_until<=now() or j.token_hash is distinct from encode(extensions.digest(p_token,'sha256'),'hex') then raise exception 'Invalid lease';end if;
 update forever.provider_sync_queue set attempts=attempts+1,last_http=p_http,last_error=left(p_error,150),state=case when p_http=404 or attempts>=2 then 'deferred' else 'queued' end,next_attempt_at=now()+interval '1 hour' where job_id=p_job and state='queued';
end $$;
create function public.everpath_provider_sync_finish(p_token text,p_status text,p_wait integer,p_batch jsonb,p_error text) returns boolean language plpgsql security invoker set search_path='' as $$
declare j forever.provider_sync_control%rowtype;begin
 select * into j from forever.provider_sync_control where singleton for update;
 if not j.claimed or j.token_hash is distinct from encode(extensions.digest(p_token,'sha256'),'hex') then return false;end if;
 update forever.provider_sync_control set status=p_status,token_hash=null,claimed=false,lease_until=null,next_tick_at=now()+make_interval(secs=>greatest(0,least(p_wait,172800))),batches=batches+1,last_batch=p_batch,last_error=left(p_error,200),updated_at=now() where singleton;return true;
end $$;
create function public.everpath_read_provider_payload(p_path text,p_params jsonb default '{}'::jsonb) returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('data',p.payload,'meta',p.meta,'build',p.build,'savedAt',p.fetched_at,'reviewStatus',p.review_status) from forever.provider_sync_queue j join forever.provider_payloads p using(job_id) where j.path=p_path and j.params=p_params and j.state='saved'
$$;
create function forever.provider_sync_tick() returns void language plpgsql security invoker set search_path='' as $$
declare j forever.provider_sync_control%rowtype;q forever.quest_job_control%rowtype;token text;begin
 select * into q from forever.quest_job_control where singleton for update;
 select * into j from forever.provider_sync_control where singleton for update;
 if j.status in ('completed','completed-with-deferred','failed','stopped') then perform cron.unschedule('everpath-provider-full-sync') where exists(select 1 from cron.job where jobname='everpath-provider-full-sync');return;end if;
 if j.next_tick_at>now() or coalesce(j.lease_until,'-infinity'::timestamptz)>now() or coalesce(q.lease_until,'-infinity'::timestamptz)>now() then return;end if;
 if q.status in ('quota-wait') and q.next_tick_at>now() then return;end if;
 if not exists(select 1 from vault.secrets where name='everpath_quest_sync_provider') then return;end if;
 token:=encode(extensions.gen_random_bytes(32),'hex');
 update forever.provider_sync_control set token_hash=encode(extensions.digest(token,'sha256'),'hex'),claimed=false,lease_until=now()+interval '100 seconds',updated_at=now() where singleton;
 perform net.http_post(url:='https://sabqnocmojsvqchufplj.supabase.co/functions/v1/everpath-provider-sync',body:='{}'::jsonb,headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||token),timeout_milliseconds:=95000);
end $$;
create or replace function forever.quest_sync_tick() returns void language plpgsql security invoker set search_path='' as $$
declare job forever.quest_job_control%rowtype;other forever.provider_sync_control%rowtype;token text;begin
 select * into job from forever.quest_job_control where singleton for update;
 select * into other from forever.provider_sync_control where singleton for update;
 if job.status in ('completed','completed-with-deferred','failed','stopped') then perform cron.unschedule('everpath-quest-full-sync') where exists(select 1 from cron.job where jobname='everpath-quest-full-sync');return;end if;
 if job.status not in ('running','quota-wait','retry-wait') or job.next_tick_at>now() or coalesce(job.lease_until,'-infinity'::timestamptz)>now() or coalesce(other.lease_until,'-infinity'::timestamptz)>now() or (other.status='quota-wait' and other.next_tick_at>now()) then return;end if;
 if pg_database_size(current_database())>=367001600 then update forever.quest_job_control set status='retry-wait',last_error='Storage safety ceiling',next_tick_at=now()+interval '1 hour' where singleton;return;end if;
 token:=encode(extensions.gen_random_bytes(32),'hex');
 update forever.quest_job_control set token_hash=encode(extensions.digest(token,'sha256'),'hex'),claimed=false,lease_until=now()+interval '115 seconds',updated_at=now() where singleton;
 perform net.http_post(url:='https://sabqnocmojsvqchufplj.supabase.co/functions/v1/everpath-quest-sync',body:='{}'::jsonb,headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||token),timeout_milliseconds:=110000);
end $$;
revoke all on function public.everpath_provider_sync_claim(text),public.everpath_provider_sync_reserve(text),public.everpath_provider_sync_next(text),public.everpath_provider_sync_stage(text,bigint,jsonb,jsonb,text,jsonb,jsonb),public.everpath_provider_sync_defer(text,bigint,integer,text),public.everpath_provider_sync_finish(text,text,integer,jsonb,text),public.everpath_read_provider_payload(text,jsonb),forever.provider_sync_tick() from public,anon,authenticated;
grant execute on function public.everpath_provider_sync_claim(text),public.everpath_provider_sync_reserve(text),public.everpath_provider_sync_next(text),public.everpath_provider_sync_stage(text,bigint,jsonb,jsonb,text,jsonb,jsonb),public.everpath_provider_sync_defer(text,bigint,integer,text),public.everpath_provider_sync_finish(text,text,integer,jsonb,text),public.everpath_read_provider_payload(text,jsonb) to service_role;
revoke all on function forever.provider_sync_tick() from service_role;
