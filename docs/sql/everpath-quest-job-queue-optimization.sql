-- Applied after 8 synthetic equivalence scenarios; original lease validation retained.
BEGIN;
SET LOCAL lock_timeout='750ms';
SET LOCAL statement_timeout='8s';
CREATE OR REPLACE FUNCTION public.everpath_quest_job_queue(p_token text, p_limit integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare job forever.quest_job_control%rowtype;begin
 select * into job from forever.quest_job_control where singleton;
 if not job.claimed or job.lease_until<=now() or job.token_hash is distinct from encode(extensions.digest(p_token,'sha256'),'hex') then raise exception 'Invalid lease';end if;
 return (with candidates as materialized (
 select q.quest_id,s.last_http,s.attempts,s.next_attempt_at from forever.quests q left join forever.quest_sync_state s using(quest_id) where q.status='indexed'
 ), chosen as (
 select c.quest_id,exists(select 1 from forever.quest_instances i where i.quest_id=c.quest_id) as instance_first
 from candidates c where c.last_http is distinct from 404 and coalesce(c.attempts,0)<3 and coalesce(c.next_attempt_at,now())<=now()
 order by instance_first desc,c.quest_id limit greatest(1,least(p_limit,24))
 )
 select jsonb_build_object(
 'ids',coalesce((select jsonb_agg(quest_id order by instance_first desc,quest_id) from chosen),'[]'::jsonb),
 'pending',count(*) filter(where last_http is distinct from 404 and coalesce(attempts,0)<3),
 'deferred',count(*) filter(where last_http=404 or attempts>=3),
 'nextRetry',min(next_attempt_at) filter(where last_http is distinct from 404 and attempts<3 and next_attempt_at>now()))
 from candidates);
end $function$

COMMIT;
