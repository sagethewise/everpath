-- Applied 2026-12-18; retain existing text-normalization semantics.
BEGIN;
SET LOCAL lock_timeout='750ms';
SET LOCAL statement_timeout='8s';
CREATE OR REPLACE FUNCTION forever.archive_text_params(p jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path='' AS $$ SELECT coalesce(jsonb_object_agg(key,value),'{}'::jsonb) FROM jsonb_each_text(p) $$;
REVOKE ALL ON FUNCTION forever.archive_text_params(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION forever.archive_text_params(jsonb) TO service_role;
CREATE INDEX IF NOT EXISTS provider_archive_normalized_params_idx ON forever.provider_sync_queue (path, forever.archive_text_params(params)) WHERE state='saved' AND refresh_required IS FALSE AND reused_source IS NULL;
CREATE OR REPLACE FUNCTION public.everpath_provider_archive_read(p_path text, p_params jsonb)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
select jsonb_build_object('data',p.payload,'meta',p.meta,'fetchedAt',p.fetched_at)
from forever.provider_sync_queue q join forever.provider_payloads p using(job_id)
where p_path ~ '^(vendors(/[1-9][0-9]{0,8})?|items/[1-9][0-9]{0,8}|professions(/[a-z-]{1,40})?|gathering/(herbalism|mining|skinning|fishing)|quests(/[1-9][0-9]{0,8})?)$'
and q.path=p_path and jsonb_typeof(p_params)='object' and octet_length(p_params::text)<=1024
and forever.archive_text_params(q.params)=p_params
and q.state='saved' and q.refresh_required is false and q.reused_source is null
and p.review_status='source-record' and p.fetched_at>=now()-interval '7 days'
and jsonb_typeof(p.payload) in ('array','object') and jsonb_typeof(p.meta)='object'
and octet_length(p.payload::text)+octet_length(p.meta::text)<=1000000
order by p.fetched_at desc limit 1;
$function$

COMMIT;
