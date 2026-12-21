create or replace function public.everpath_quest_catalogue_faction_page(p_after bigint default 0,p_limit integer default 50,p_search text default null,p_faction text default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 with candidates as (
 select q.quest_id as id,q.name,q.zone,q.faction as side,q.quest_level as level,q.required_level as "requiredLevel",q.status from forever.quests q
 where q.status in ('indexed','detailed') and coalesce(q.detail->>'notImplemented','false')<>'true'
 and p_faction in ('alliance','horde') and lower(q.faction) in (p_faction,'both')
 and q.quest_id>greatest(0,p_after) and (nullif(trim(p_search),'') is null or q.quest_id::text=trim(p_search) or strpos(lower(coalesce(q.name,'')),lower(trim(p_search)))>0 or strpos(lower(coalesce(q.zone,'')),lower(trim(p_search)))>0)
 order by q.quest_id limit greatest(1,least(p_limit,100))+1
 ), page as (select * from candidates order by id limit greatest(1,least(p_limit,100)))
 select jsonb_build_object('source','supabase-archive','rows',coalesce((select jsonb_agg(to_jsonb(page) order by id) from page),'[]'::jsonb),'nextAfter',case when (select count(*) from candidates)>(select count(*) from page) then (select max(id) from page) end,'attribution','Data from ForeverDB.net')
$$;
revoke all on function public.everpath_quest_catalogue_faction_page(bigint,integer,text,text) from public,anon,authenticated;
grant execute on function public.everpath_quest_catalogue_faction_page(bigint,integer,text,text) to service_role;
