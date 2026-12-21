-- Only reviewed canonical records; candidate/import tables never enter these RPCs.
create or replace function public.everpath_quest_canonical_chain(p_id bigint)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
 'previous',coalesce(jsonb_agg(jsonb_build_object('id',c.related_quest_id,'name',coalesce(q.name,c.related_name),'relation',c.relation,'source',c.source) order by c.related_quest_id,c.relation) filter(where c.direction='previous'),'[]'::jsonb),
 'next',coalesce(jsonb_agg(jsonb_build_object('id',c.related_quest_id,'name',coalesce(q.name,c.related_name),'relation',c.relation,'source',c.source) order by c.related_quest_id,c.relation) filter(where c.direction='next'),'[]'::jsonb))
 from forever.quest_chains c left join forever.quests q on q.quest_id=c.related_quest_id where c.quest_id=p_id
$$;
create or replace function public.everpath_read_quest(p_id bigint)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('quest',q.detail || jsonb_build_object('chain',coalesce(q.detail->'chain','{}'::jsonb)||public.everpath_quest_canonical_chain(q.quest_id)),'savedAt',q.detailed_at,'build',q.build,'sourceMeta',q.source_meta)
 from forever.quests q where q.quest_id=p_id and (q.status='detailed' or (q.status='indexed' and q.detailed_at is not null and coalesce(q.detail->>'notImplemented','false')<>'true')) and q.detail is not null
$$;
create or replace function public.everpath_quest_catalogue_page(p_after bigint default 0,p_limit integer default 50,p_search text default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 with candidates as (
 select q.quest_id as id,q.name,q.zone,q.faction as side,q.quest_level as level,q.required_level as "requiredLevel",q.status from forever.quests q
 where q.status in ('indexed','detailed') and coalesce(q.detail->>'notImplemented','false')<>'true'
 and q.quest_id>greatest(0,p_after) and (nullif(trim(p_search),'') is null or q.quest_id::text=trim(p_search) or strpos(lower(coalesce(q.name,'')),lower(trim(p_search)))>0 or strpos(lower(coalesce(q.zone,'')),lower(trim(p_search)))>0)
 order by q.quest_id limit greatest(1,least(p_limit,100))+1
 ), page as (select * from candidates order by id limit greatest(1,least(p_limit,100)))
 select jsonb_build_object('source','supabase-archive','rows',coalesce((select jsonb_agg(to_jsonb(page) order by id) from page),'[]'::jsonb),'nextAfter',case when (select count(*) from candidates)>(select count(*) from page) then (select max(id) from page) end,'attribution','Data from ForeverDB.net')
$$;
create or replace function public.everpath_quest_catalogue_detail(p_id bigint)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('source','supabase-archive','quest',(
 select jsonb_build_object('id',q.quest_id,'name',q.name,'zone',q.zone,'side',q.faction,'level',q.quest_level,'requiredLevel',q.required_level,'status',q.status,'chain',public.everpath_quest_canonical_chain(q.quest_id))
 from forever.quests q where q.quest_id=p_id and q.status in ('indexed','detailed') and coalesce(q.detail->>'notImplemented','false')<>'true'),'attribution','Data from ForeverDB.net')
$$;
revoke all on function public.everpath_quest_canonical_chain(bigint),public.everpath_read_quest(bigint),public.everpath_quest_catalogue_page(bigint,integer,text),public.everpath_quest_catalogue_detail(bigint) from public,anon,authenticated;
grant execute on function public.everpath_quest_canonical_chain(bigint),public.everpath_read_quest(bigint),public.everpath_quest_catalogue_page(bigint,integer,text),public.everpath_quest_catalogue_detail(bigint) to service_role;
