begin;
create or replace function public.everpath_addon_coverage()
returns jsonb language sql stable security invoker set search_path = ''
as $function$
select jsonb_build_object('schemaVersion',1,'records',coalesce(jsonb_agg(to_jsonb(s) order by s.addon,s.kind,s.quality),'[]'::jsonb))
from (select addon,kind,quality,count(*)::integer as count from addon_data.observations group by addon,kind,quality) s;
$function$;
revoke all on function public.everpath_addon_coverage() from public,anon,authenticated;
grant execute on function public.everpath_addon_coverage() to service_role;
commit;
