/** Same canonical NPC RPCs used by Dungeon Diaries. Contact-only records are valid, not creature evidence. */
const validId=v=>Number.isSafeInteger(v)&&v>0&&v<=999999999;
const text=v=>typeof v==='string'&&v.trim()?v:null;
const rows=v=>Array.isArray(v)?v:[];
const identity=v=>validId(v?.id)&&text(v.name)?{id:v.id,name:v.name}:null;
const coordinate=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100?v:null;
export function createNpcCatalogueService({rpc}){
 return {
  async page({after=0,limit=30,search=null}={}){
   if(!(after===0||validId(after))||!Number.isSafeInteger(limit)||limit<1||limit>100||search!==null&&(typeof search!=='string'||search.length>100))throw Error('Invalid NPC catalogue query');
   const r=await rpc('everpath_npc_catalogue_page',{p_after:after,p_limit:limit,p_search:search?.trim()||null});
   if(r?.source!=='supabase-archive'||!Array.isArray(r.rows)||r.rows.length>limit||r.rows.some((v,i)=>!identity(v)||v.id<=(i?r.rows[i-1].id:after))||r.nextAfter!==null&&(!validId(r.nextAfter)||r.nextAfter!==r.rows.at(-1)?.id))throw Error('NPC archive unavailable');
   return {source:r.source,nextAfter:r.nextAfter,rows:r.rows.map(v=>({...identity(v),roles:rows(v.roles).filter(role=>['creatures','vendors','quest'].includes(role))}))};
  },
  async detail({id}={}){
   if(!validId(id))throw Error('Invalid NPC ID');
   const r=await rpc('everpath_npc_catalogue_detail',{p_id:id});
   if(r?.source!=='supabase-archive'||r.npc!==null&&(!identity(r.npc)||r.npc.id!==id))throw Error('NPC archive unavailable');
   if(!r.npc)return {source:r.source,npc:null};
   const n=r.npc;
   return {source:r.source,npc:{...identity(n),title:text(n.title),faction:text(n.faction),vendor:n.vendor===true,
    locations:rows(n.locations).flatMap(v=>text(v?.zone)||text(v?.instance)?[{zone:text(v.zone),instance:text(v.instance),x:text(v.instance)?null:coordinate(v.x),y:text(v.instance)?null:coordinate(v.y)}]:[]),
    quests:rows(n.quests).flatMap(v=>identity(v)&&['start','end'].includes(v.kind)?[{...identity(v),kind:v.kind}]:[]),
    drops:rows(n.drops).flatMap(v=>identity(v)?[{...identity(v),source:text(v.source)}]:[])}};
  }
 };
}
