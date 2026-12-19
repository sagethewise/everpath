create function public.everpath_travel_eg_link_read() returns jsonb language sql stable security invoker set search_path to '' as $$
select jsonb_build_object('source',s.provenance,'masters',coalesce(jsonb_agg(o.payload order by o.observation_key) filter(where o.observation_kind='flight-master'),'[]'::jsonb),'routes',coalesce(jsonb_agg(o.payload order by o.observation_key) filter(where o.observation_kind='flight-route'),'[]'::jsonb),'teleports',coalesce(jsonb_agg(o.payload order by o.observation_key) filter(where o.observation_kind='teleport'),'[]'::jsonb),'portals',coalesce(jsonb_agg(o.payload order by o.observation_key) filter(where o.observation_kind='mage-portal'),'[]'::jsonb))
from forever.travel_sources s join forever.travel_observations o using(source_id)
where s.source_id='eg-link:2a8e1ca08a230b202298e07fc6be4247e8e27ec8' and s.provider='eg-link' group by s.source_id,s.provenance;
$$;
revoke all on function public.everpath_travel_eg_link_read() from public,anon,authenticated;
grant execute on function public.everpath_travel_eg_link_read() to service_role;
