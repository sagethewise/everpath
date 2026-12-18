create or replace function public.everpath_zone_quest_archive(p_zone text)
returns jsonb language sql stable security invoker set search_path=''
as $fn$
with matched as (
 select q.quest_id,q.detailed_at,jsonb_build_object('id',q.detail->'id','name',q.detail->'name','level',q.detail->'level','requiredLevel',q.detail->'requiredLevel','side',q.detail->'side','source',q.detail->'source','starts',q.detail->'starts','ends',q.detail->'ends','chain',q.detail->'chain','seenInForever',q.detail->'knownInForever') as record
 from forever.quests q
 where length(trim(p_zone)) between 1 and 90 and lower(q.zone)=lower(trim(p_zone))
 and q.status='detailed' and q.detail->>'id'=q.quest_id::text
 and q.detailed_at>=now()-interval '7 days'
 order by q.quest_id limit 501
), bounded as (select * from matched order by quest_id limit 500)
select jsonb_build_object('records',coalesce(jsonb_agg(record order by quest_id),'[]'::jsonb),'oldestFetchedAt',min(detailed_at),'newestFetchedAt',max(detailed_at),'truncated',(select count(*)>500 from matched),'complete',false) from bounded;
$fn$;
revoke all on function public.everpath_zone_quest_archive(text) from public,anon,authenticated;
grant execute on function public.everpath_zone_quest_archive(text) to service_role;