create or replace function public.everpath_read_recipe_record(p_profession text,p_spell_id bigint,p_name text)
returns jsonb language sql stable security invoker set search_path to '' as $function$
select jsonb_build_object('source','supabase-archive','recipe',p.payload->'recipes'->(i.list_ordinal::integer),'build',p.build)
from forever.provider_entity_index i
join forever.provider_payloads p on p.job_id=i.list_job_id
join forever.provider_sync_queue q on q.job_id=p.job_id
where i.domain='recipes' and i.entity_key=p_profession||':'||p_spell_id::text and lower(i.name)=lower(p_name)
and q.family='professions/{slug}' and q.state='saved'
and p.payload->'recipes'->(i.list_ordinal::integer)->>'spellId'=p_spell_id::text
and lower(p.payload->'recipes'->(i.list_ordinal::integer)->>'name')=lower(p_name)
and not exists(select 1 from addon_data.profession_recipe_confirmations c where c.recipe_id=p_spell_id::text and lower(c.recipe_name)=lower(p_name) and c.profession<>p_profession)
limit 1
$function$;
revoke all on function public.everpath_read_recipe_record(text,bigint,text) from public,anon,authenticated;
grant execute on function public.everpath_read_recipe_record(text,bigint,text) to service_role;