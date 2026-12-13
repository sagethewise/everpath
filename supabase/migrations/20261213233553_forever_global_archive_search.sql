create function public.everpath_search_archive(p_query text,p_limit integer default 24) returns jsonb
language sql stable security invoker set search_path='' as $$
with term as (select lower(btrim(p_query)) as q where length(btrim(p_query)) between 2 and 80),
candidates as (
 select 'quest'::text as kind,quest_id::text as entity_id,name,zone as context,status='detailed' as detailed,case when status='not_implemented' then 'not_implemented' else status end as coverage
 from forever.quests cross join term where (indexed_at is not null or status='detailed') and (strpos(lower(name),term.q)>0 or quest_id::text=term.q)
 union all
 select 'spell',s.spell_id::text,s.payload#>>'{data,name}','',true,'detailed' from forever.spell_discovery s cross join term where s.status='fetched' and s.payload#>>'{data,id}'=s.spell_id::text and (strpos(lower(s.payload#>>'{data,name}'),term.q)>0 or s.spell_id::text=term.q)
 union all
 select case i.domain when 'spells' then 'spell' else 'item' end,i.entity_key,i.name,'',coalesce(d.state='saved',false),'indexed' from forever.provider_entity_index i join forever.provider_sync_queue l on l.job_id=i.list_job_id and l.state='saved' left join forever.provider_sync_queue d on d.job_id=i.detail_job_id cross join term where i.domain in ('items','spells') and i.entity_key ~ '^[1-9][0-9]{0,8}$' and (strpos(lower(i.name),term.q)>0 or i.entity_key=term.q)
 union all
 select g.kind,g.slug,g.name,'',true,'guide' from public.forever_instance_guides g cross join term where g.published and g.kind in ('raid','dungeon') and strpos(lower(g.name),term.q)>0
), dedup as (
 select distinct on(kind,entity_id) kind,entity_id,name,context,detailed,coverage from candidates where coalesce(name,'')<>'' order by kind,entity_id,detailed desc,coverage
), ranked as (
 select d.*,case when lower(name)=term.q or entity_id=term.q then 0 when left(lower(name),length(term.q))=term.q then 1 else 2 end as rank
 from dedup d cross join term order by rank,detailed desc,lower(name),kind,entity_id limit greatest(1,least(coalesce(p_limit,24),40))
)
select jsonb_build_object('results',coalesce(jsonb_agg(jsonb_build_object('kind',kind,'id',entity_id,'name',name,'context',context,'detailed',detailed,'coverage',coverage) order by rank,detailed desc,lower(name),kind,entity_id),'[]'::jsonb),'source','supabase-archive') from ranked
$$;
revoke all on function public.everpath_search_archive(text,integer) from public,anon,authenticated;
grant execute on function public.everpath_search_archive(text,integer) to service_role;
comment on function public.everpath_search_archive(text,integer) is 'Bounded server-only name/ID search over indexed quests, spells, items and published instance guides. No raw source data, no provider requests. Catalogue matches are not detail verification.';

