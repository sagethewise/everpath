create or replace function public.everpath_quest_archive_read(p_id bigint)
returns jsonb language sql stable security invoker set search_path=''
as $fn$
select jsonb_build_object('data',jsonb_build_object('id',q.detail->'id','name',q.detail->'name','zone',q.detail->'zone','level',q.detail->'level','requiredLevel',q.detail->'requiredLevel','side',q.detail->'side','source',q.detail->'source','knownInForever',q.detail->'knownInForever','starts',q.detail->'starts','ends',q.detail->'ends','chain',q.detail->'chain'),'meta',q.source_meta,'fetchedAt',q.detailed_at)
from forever.quests q
where p_id between 1 and 100000000 and q.quest_id=p_id and q.status='detailed'
and q.detail->>'id'=p_id::text and jsonb_typeof(q.detail)='object'
and jsonb_typeof(q.source_meta)='object' and q.detailed_at>=now()-interval '7 days'
and octet_length(q.detail::text)<=1000000;
$fn$;
revoke all on function public.everpath_quest_archive_read(bigint) from public,anon,authenticated;
grant execute on function public.everpath_quest_archive_read(bigint) to service_role;