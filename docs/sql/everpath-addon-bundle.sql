CREATE OR REPLACE FUNCTION public.everpath_addon_bundle(p_service text,p_zone text,p_id bigint,p_profession text,p_record_kind text,p_record_zone text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
select case when p_service in ('npc','quest','vendor','trainer','gathering','travel') and (p_zone is null or length(p_zone) between 1 and 90) and (p_record_zone is null or length(p_record_zone) between 1 and 90) and (p_id is null or p_id between 1 and 100000000) and (p_profession is null or p_profession in ('herbalism','mining','skinning','fishing')) and (p_record_kind is null or (p_service=p_record_kind) or (p_service='trainer' and p_record_kind='npc')) then
jsonb_build_object('evidence',public.everpath_addon_service_evidence(p_service,p_zone,p_id,p_profession),'records',case
when p_record_kind='npc' and p_record_zone is not null then public.everpath_observed_npcs(p_record_zone)
when p_record_kind in ('vendor','trainer') and p_record_zone is not null and p_id is not null then public.everpath_observed_services(p_record_zone,p_id,p_record_kind)
when p_record_kind in ('quest','gathering','travel') then public.everpath_observed_atlas(p_record_kind,p_record_zone,p_id,p_profession)
else '[]'::jsonb end) else null end;
$$;
REVOKE ALL ON FUNCTION public.everpath_addon_bundle(text,text,bigint,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.everpath_addon_bundle(text,text,bigint,text,text,text) TO service_role;
