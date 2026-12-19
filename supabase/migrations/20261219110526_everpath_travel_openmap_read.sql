create function public.everpath_travel_openmap_read() returns jsonb language sql stable security invoker set search_path to '' as $$
select jsonb_build_object('source',s.provenance,'flightIdentities',(select coalesce(jsonb_agg(n.payload order by n.node_id),'[]'::jsonb) from forever.travel_nodes n where n.source_id=s.source_id),'flightPaths',(select coalesce(jsonb_agg(r.payload order by r.from_id,r.to_id),'[]'::jsonb) from forever.travel_routes r where r.source_id=s.source_id),'services',(select coalesce(jsonb_agg(t.payload order by t.service_id),'[]'::jsonb) from forever.travel_services t where t.source_id=s.source_id))
from forever.travel_sources s where s.provider='openmap' and s.source_id='openmap:17eda84a171a0a95f8f45e20aaaa919d231396e3';
$$;
revoke all on function public.everpath_travel_openmap_read() from public,anon,authenticated;
grant execute on function public.everpath_travel_openmap_read() to service_role;
