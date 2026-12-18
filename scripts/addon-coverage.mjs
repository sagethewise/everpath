// Server-only database-first aggregate read. No player data, provider calls or credentials in responses.
const KINDS={collector:new Set(['quest_observation','encounter_observation','loot_observation','profession_observation','character_observation']),explorer:new Set(['npc_observation']),flight:new Set(['flight_master_snapshot','transport_journey']),gathering:new Set(['gathering'])};
export function createAddonCoverageService({env=process.env,send=fetch,now=Date.now}={}){
 let saved=null,pending=null;
 const unavailable=()=>({schemaVersion:1,source:'addon_database',status:'unavailable',records:[],total:null,observed:null,needsReview:null});
 return async function addonCoverage(input={}){
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length)throw Error('Invalid addon coverage request');
  if(saved&&saved.until>now())return structuredClone(saved.value);
  if(pending)return structuredClone(await pending);
  const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL, key=env.SUPABASE_SERVICE_ROLE_KEY;
  if(!base||!key)return unavailable();
  pending=(async()=>{
   try{
    const url=new URL('/rest/v1/rpc/everpath_addon_coverage',base);
    if(url.protocol!=='https:'||url.username||url.password)return unavailable();
    const response=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:'{}',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(3000)});
    if(!response.ok)return unavailable();
    const body=await response.json();
    if(body?.schemaVersion!==1||!Array.isArray(body.records)||body.records.length>24)return unavailable();
    const records=[],seen=new Set();
    for(const row of body.records){
     if(!Object.hasOwn(KINDS,row?.addon)||!KINDS[row.addon].has(row.kind)||!['observed','needs_review'].includes(row.quality)||!Number.isSafeInteger(row.count)||row.count<0)return unavailable();
     const id=[row.addon,row.kind,row.quality].join(':');
     if(seen.has(id))return unavailable();
     seen.add(id);
     records.push({addon:row.addon,kind:row.kind,quality:row.quality,count:row.count});
    }
    const observed=records.filter(r=>r.quality==='observed').reduce((n,r)=>n+r.count,0);
    const needsReview=records.filter(r=>r.quality==='needs_review').reduce((n,r)=>n+r.count,0);
    if(!Number.isSafeInteger(observed+needsReview))return unavailable();
    const value={schemaVersion:1,source:'addon_database',status:'available',records,total:observed+needsReview,observed,needsReview};
    saved={value,until:now()+60000};
    return value;
   }catch{return unavailable()}
  })().finally(()=>{pending=null});
  return structuredClone(await pending);
 }
}
