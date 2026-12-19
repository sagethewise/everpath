CREATE OR REPLACE FUNCTION public.everpath_quest_archive_read(p_id bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
select jsonb_build_object('data',jsonb_build_object('id',q.detail->'id','name',q.detail->'name','zone',q.detail->'zone','level',q.detail->'level','requiredLevel',q.detail->'requiredLevel','side',q.detail->'side','source',q.detail->'source','knownInForever',q.detail->'knownInForever','starts',q.detail->'starts','ends',q.detail->'ends','chain',q.detail->'chain'),'meta',q.source_meta,'fetchedAt',q.detailed_at)
from forever.quests q
where p_id between 1 and 100000000 and q.quest_id=p_id and q.status='detailed'
and q.detail->>'id'=p_id::text and jsonb_typeof(q.detail)='object'
and jsonb_typeof(q.source_meta)='object' and q.detailed_at is not null and q.detailed_at<=now()
and octet_length(q.detail::text)<=1000000;
$function$;
CREATE OR REPLACE FUNCTION public.everpath_zone_quest_archive(p_zone text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with matched as (
 select q.quest_id,q.detailed_at,jsonb_build_object('id',q.detail->'id','name',q.detail->'name','level',q.detail->'level','requiredLevel',q.detail->'requiredLevel','side',q.detail->'side','source',q.detail->'source','starts',q.detail->'starts','ends',q.detail->'ends','chain',q.detail->'chain','seenInForever',q.detail->'knownInForever') as record
 from forever.quests q
 where length(trim(p_zone)) between 1 and 90 and lower(q.zone)=lower(trim(p_zone))
 and q.status='detailed' and q.detail->>'id'=q.quest_id::text
 and q.detailed_at is not null and q.detailed_at<=now()
 order by q.quest_id limit 501
), bounded as (select * from matched order by quest_id limit 500)
select jsonb_build_object('records',coalesce(jsonb_agg(record order by quest_id),'[]'::jsonb),'oldestFetchedAt',min(detailed_at),'newestFetchedAt',max(detailed_at),'truncated',(select count(*)>500 from matched),'complete',false) from bounded;
$function$;
