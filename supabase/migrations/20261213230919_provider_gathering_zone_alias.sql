create function public.everpath_read_gathering_archive(p_path text,p_zone text) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare map_key text;n bigint;begin
 if p_path not in ('gathering/herbalism','gathering/mining','gathering/skinning','gathering/fishing') or p_zone is null or length(btrim(p_zone)) not between 1 and 90 then return null;end if;
 if p_zone ~ '^[1-9][0-9]{0,10}$' then return public.everpath_read_provider_payload(p_path,jsonb_build_object('zone',p_zone));end if;
 select count(distinct x->>'id'),min(x->>'id') into n,map_key
 from forever.provider_sync_queue q join forever.provider_payloads p using(job_id) cross join lateral jsonb_array_elements(case when jsonb_typeof(p.payload)='array' then p.payload else '[]'::jsonb end) x
 where q.path='zones' and q.state='saved' and x->>'type'='3' and lower(x->>'name')=lower(btrim(p_zone)) and x->>'id' ~ '^[1-9][0-9]{0,10}$';
 if n<>1 then return null;end if;
 return public.everpath_read_provider_payload(p_path,jsonb_build_object('zone',map_key));
end $$;
revoke all on function public.everpath_read_gathering_archive(text,text) from public,anon,authenticated;
grant execute on function public.everpath_read_gathering_archive(text,text) to service_role;
