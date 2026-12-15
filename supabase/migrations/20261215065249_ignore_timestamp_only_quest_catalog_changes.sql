-- A bulk timestamp-only update is not sufficient evidence of changed quest content.
do $fix$
declare d text;
begin
 select pg_get_functiondef('public.everpath_stage_quest_catalog(integer,integer,text,jsonb,jsonb)'::regprocedure) into d;
 if strpos(d,'forever.quests.catalog is distinct from excluded.catalog')=0 then raise exception 'Expected quest comparison missing';end if;
 d:=replace(d,'forever.quests.catalog is distinct from excluded.catalog','(forever.quests.catalog - ''updated'') is distinct from (excluded.catalog - ''updated'')');
 execute d;
end $fix$;
-- Restore only demonstrably identical archived detail records already marked for a
-- refresh by the first scan. Never clear missing IDs or substantive differences.
with restored as (
 update forever.quests q set status=case when q.detail->>'notImplemented'='true' then 'not_implemented' else 'detailed' end,updated_at=now()
 from forever.quest_sources s
 where s.quest_id=q.quest_id and s.provider='ForeverDB' and s.record_kind='detail'
 and q.status='indexed' and q.detail is not null and q.detailed_at is not null
 and q.indexed_at>=(select max(created_at) from forever.catalog_refresh_events where domain='quests')
 and (q.catalog-'updated')=(s.payload-'updated')
 returning q.quest_id
) select count(*) as restored_timestamp_only from restored;

