-- Read-only, exact ID + name matching; no provider request and no raw observation exposure.
create or replace function public.everpath_resolve_recipe_atlas_sources(p_sources jsonb)
returns jsonb language sql stable security invoker set search_path to '' as $function$
with inputs as materialized (
 select ord,v->>'kind' kind,v->>'id' id,v->>'name' name,nullif(v->>'zone','') requested_zone
 from jsonb_array_elements(case when jsonb_typeof(p_sources)='array' then p_sources else '[]'::jsonb end) with ordinality s(v,ord)
 where ord<=80 and v->>'kind' in ('trainer','vendor','drop','npc','quest')
 and v->>'id' ~ '^[1-9][0-9]{0,8}$' and length(v->>'name') between 1 and 180
),
provider as materialized (
 select i.ord,i.kind,i.id,i.name,i.requested_zone,e.domain,p.payload
 from inputs i join forever.provider_entity_index e on e.entity_key=i.id and lower(e.name)=lower(i.name)
 join forever.provider_payloads p on p.job_id=e.detail_job_id
 where i.kind<>'quest' and e.domain in ('creatures','vendors')
 and p.payload->>'id'=i.id and lower(p.payload->>'name')=lower(i.name)
),
candidates as (
 select ord,kind,id,name,requested_zone,payload->>'zone' zone,payload->'x' x,payload->'y' y,
 'provider_vendor' evidence,coalesce(payload->>'seenInForever'='true',false) observed,1 priority
 from provider where domain='vendors'
 union all
 select p.ord,p.kind,p.id,p.name,p.requested_zone,l.v->>'zone',l.v->'x',l.v->'y',
 'provider_creature',coalesce(l.v->>'seenInForever'='true',false),3
 from provider p cross join lateral jsonb_array_elements(case when jsonb_typeof(p.payload->'locations')='array' then p.payload->'locations' else '[]'::jsonb end) l(v)
 where p.domain='creatures'
 union all
 select i.ord,i.kind,i.id,i.name,i.requested_zone,o.payload#>>'{position,zone}',
 case when jsonb_typeof(o.payload#>'{position,x}')='number' and (o.payload#>>'{position,x}')::numeric between 0 and 1 then to_jsonb((o.payload#>>'{position,x}')::numeric*100) end,
 case when jsonb_typeof(o.payload#>'{position,y}')='number' and (o.payload#>>'{position,y}')::numeric between 0 and 1 then to_jsonb((o.payload#>>'{position,y}')::numeric*100) end,
 'addon_interaction',true,2
 from inputs i join addon_data.observations o on o.kind='npc_observation' and o.quality='observed'
 and o.payload#>>'{npc,npcID}'=i.id and lower(o.payload#>>'{npc,name}')=lower(i.name)
 where i.kind<>'quest'
 union all
 select i.ord,i.kind,i.id,i.name,i.requested_zone,s.v->>'zone',s.v#>'{coordinates,x}',s.v#>'{coordinates,y}',
 'quest_start',coalesce(s.v->>'seenInForever'='true',false),1
 from inputs i join forever.quests q on q.quest_id=i.id::bigint and lower(q.name)=lower(i.name)
 cross join lateral jsonb_array_elements(case when jsonb_typeof(q.detail->'starts')='array' then q.detail->'starts' else '[]'::jsonb end) s(v)
 where i.kind='quest' and coalesce(s.v->>'instance','')=''
),
valid as (
 select *,case when jsonb_typeof(x)='number' then (x#>>'{}')::numeric end nx,
 case when jsonb_typeof(y)='number' then (y#>>'{}')::numeric end ny
 from candidates where length(zone) between 1 and 120 and (requested_zone is null or lower(zone)=lower(requested_zone))
),
per_zone as (
 select distinct on (ord,lower(zone)) ord,kind,id,name,zone,nx x,ny y,evidence,observed,priority
 from valid where nx between 0 and 100 and ny between 0 and 100
 order by ord,lower(zone),observed desc,priority,nx,ny
),
ranked as (
 select *,row_number() over(partition by ord order by observed desc,priority,zone) rn from per_zone
)
select jsonb_build_object('source','supabase-archive','matches',coalesce(jsonb_agg(jsonb_build_object('index',ord-1,'kind',kind,'id',id::bigint,'name',name,'zone',zone,'x',x,'y',y,'evidence',evidence,'observed',observed) order by ord,rn),'[]'::jsonb))
from ranked where rn<=3
$function$;
revoke all on function public.everpath_resolve_recipe_atlas_sources(jsonb) from public,anon,authenticated;
grant execute on function public.everpath_resolve_recipe_atlas_sources(jsonb) to service_role;