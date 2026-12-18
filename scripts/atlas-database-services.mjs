import {createDatabaseFirstService} from './database-first.mjs';
const services=new Set(['npc','quest','vendor','trainer','gathering','travel']);
const validZone=v=>typeof v==='string'&&v.length<=90&&/^[\w\s'’\-]*$/.test(v);
const positiveId=v=>Number.isSafeInteger(v)&&v>0&&v<=100000000;
const professions=new Set(['herbalism','mining','skinning','fishing']);
export function createAddonEvidenceReader({env=process.env,send=fetch}={}){
 return async(service,input)=>{
  if(!services.has(service)||!input||typeof input!=='object'||Array.isArray(input))return null;
  const zone=input.scope==='all'?null:input.zone??null;
  if(zone!==null&&!validZone(zone))return null;
  const id=['quest','vendor','trainer'].includes(service)?input.id??null:null;
  if(id!==null&&!positiveId(id))return null;
  const profession=service==='gathering'?input.profession??null:null;
  if(profession!==null&&!professions.has(profession))return null;
  const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
  if(!base||!key)return null;
  try{
   const url=new URL('/rest/v1/rpc/everpath_addon_service_evidence',base);
   if(url.protocol!=='https:'||url.username||url.password)return null;
   const response=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({p_service:service,p_zone:zone||null,p_id:id,p_profession:profession}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(2500)});
   if(!response.ok)return null;
   const b=await response.json();
   if(b?.status!=='available'||![b.count,b.observed,b.needsReview].every(n=>Number.isSafeInteger(n)&&n>=0)||b.observed+b.needsReview!==b.count)return null;
   return {status:'available',complete:false,reviewed:false,source:'first-party-addon',count:b.count,observed:b.observed,needsReview:b.needsReview,scope:service==='travel'?'all-transport-observations':service==='trainer'?'all-training-types-in-requested-zone-or-npc':'matching-observations'};
  }catch{return null}
 };
}
export function createAtlasDatabaseServices({routes,env=process.env,send=fetch}){
 const read=createAddonEvidenceReader({env,send});
 const wrap=(service,fallback)=>createDatabaseFirstService({read:input=>read(service,input),fallback});
 return {
  npcs:wrap('npc',routes.npcs),quests:wrap('quest',routes.quests),quest:wrap('quest',routes.quest),
  vendor:wrap('vendor',routes.vendor),trainers:wrap('trainer',routes.trainers),trainer:wrap('trainer',routes.trainer),
  gathering:wrap('gathering',routes.gathering),travel:wrap('travel',routes.travel)
 };
}
