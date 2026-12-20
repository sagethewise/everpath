-- Explore ancestors and descendants independently. Do not switch direction to
-- turn alternative sibling quests into prerequisites. Bounds are fixed server-side.
create function public.everpath_quest_chain_graph(p_id bigint)
returns jsonb language sql stable security invoker set search_path='' as $$
with recursive root as (
 select quest_id from forever.quests where quest_id=p_id and p_id between 1 and 999999999
 and status in ('indexed','detailed') and coalesce(detail->>'notImplemented','false')<>'true'
), walk(id,direction,depth) as (
 select quest_id,d.direction,0 from root cross join (values ('previous'::text),('next'::text))d(direction)
 union
 select c.related_quest_id,w.direction,w.depth+1
 from walk w join forever.quests q on q.quest_id=w.id and q.status in ('indexed','detailed')
 and coalesce(q.detail->>'notImplemented','false')<>'true'
 join forever.quest_chains c on c.quest_id=w.id and c.direction=w.direction
 where w.depth<16 and c.related_quest_id between 1 and 999999999 and c.related_quest_id<>w.id
), visited as materialized (
 select id,direction,min(depth) depth from walk group by id,direction
), distances as (
 select id,min(depth) filter(where direction='previous') previous_depth,min(depth) filter(where direction='next') next_depth,min(depth) distance
 from visited group by id
), chosen as materialized (
 select * from distances order by distance,id limit 160
), nodes as (
 select d.id,coalesce(nullif(q.name,''),(select min(nullif(c.related_name,'')) from forever.quest_chains c where c.related_quest_id=d.id),'Quest #'||d.id) name,
 case when q.status='not_implemented' or q.detail->>'notImplemented'='true' then 'not-implemented'
 when q.status in ('indexed','detailed') then q.status else 'reference' end status,
 q.faction side,q.required_level "requiredLevel",d.previous_depth "previousDepth",d.next_depth "nextDepth",
 coalesce((select jsonb_agg(distinct cr.class_slug order by cr.class_slug) from forever.class_quest_references cr where cr.quest_id=d.id),'[]'::jsonb) classes
 from chosen d left join forever.quests q on q.quest_id=d.id
), edges as materialized (
 select distinct case when c.direction='previous' then c.related_quest_id else c.quest_id end "fromId",
 case when c.direction='previous' then c.quest_id else c.related_quest_id end "toId",
 c.quest_id "reportedBy",c.direction,c.relation,c.source
 from visited v join chosen a on a.id=v.id
 join forever.quests q on q.quest_id=v.id and q.status in ('indexed','detailed') and coalesce(q.detail->>'notImplemented','false')<>'true'
 join forever.quest_chains c on c.quest_id=v.id and c.direction=v.direction
 join chosen b on b.id=c.related_quest_id
 where c.related_quest_id<>c.quest_id
), boundary as (
 select exists(select 1 from visited v join forever.quests q on q.quest_id=v.id and q.status in ('indexed','detailed') and coalesce(q.detail->>'notImplemented','false')<>'true'
 join forever.quest_chains c on c.quest_id=v.id and c.direction=v.direction
 where v.depth=16 and c.related_quest_id between 1 and 999999999 and not exists(select 1 from visited x where x.id=c.related_quest_id and x.direction=v.direction)) hit
)
select jsonb_build_object('source','supabase-archive','rootId',p_id,'exists',exists(select 1 from root),
 'nodeCount',(select count(*) from distances),'edgeCount',(select count(*) from edges),
 'depthLimit',16,'nodeLimit',160,'edgeLimit',600,
 'truncated',(select hit from boundary) or (select count(*)>160 from distances) or (select count(*)>600 from edges),
 'referenceCount',(select count(*) from nodes where status in ('reference','not-implemented')),
 'indexedCount',(select count(*) from nodes where status='indexed'),
 'nodes',coalesce((select jsonb_agg(to_jsonb(n) order by least(n."previousDepth",n."nextDepth") nulls last,n.id) from nodes n),'[]'::jsonb),
 'edges',coalesce((select jsonb_agg(to_jsonb(e) order by e.direction,e."fromId",e."toId",e.relation,e.source) from (select * from edges order by direction,"fromId","toId",relation,source limit 600)e),'[]'::jsonb))
$$;
revoke all on function public.everpath_quest_chain_graph(bigint) from public,anon,authenticated;
grant execute on function public.everpath_quest_chain_graph(bigint) to service_role;
