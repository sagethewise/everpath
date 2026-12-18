create or replace function public.everpath_provider_archive_read(p_path text,p_params jsonb)
returns jsonb language sql stable security invoker set search_path=''
as $fn$
select jsonb_build_object('data',p.payload,'meta',p.meta,'fetchedAt',p.fetched_at)
from forever.provider_sync_queue q join forever.provider_payloads p using(job_id)
where p_path ~ '^(vendors(/[1-9][0-9]{0,8})?|items/[1-9][0-9]{0,8}|professions(/[a-z-]{1,40})?|gathering/(herbalism|mining|skinning|fishing)|quests(/[1-9][0-9]{0,8})?)$'
and q.path=p_path and jsonb_typeof(p_params)='object' and octet_length(p_params::text)<=1024
and (select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) from jsonb_each_text(q.params))=p_params
and q.state='saved' and q.refresh_required is false and q.reused_source is null
and p.review_status='source-record' and p.fetched_at>=now()-interval '7 days'
and jsonb_typeof(p.payload) in ('array','object') and jsonb_typeof(p.meta)='object'
and octet_length(p.payload::text)+octet_length(p.meta::text)<=1000000
order by p.fetched_at desc limit 1;
$fn$;
revoke all on function public.everpath_provider_archive_read(text,jsonb) from public,anon,authenticated;
grant execute on function public.everpath_provider_archive_read(text,jsonb) to service_role;