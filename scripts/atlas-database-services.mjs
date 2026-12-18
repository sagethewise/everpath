import {mergeNpcRecords} from './world-data.mjs';
import {npcCategories} from '../src/lib/atlas-categories.mjs';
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
export function createObservedNpcReader({env=process.env,send=fetch}={}){
 return async input=>{
  const zone=input?.zone;
  if(!validZone(zone)||!zone.trim()||input.scope==='all')return [];
  const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
  if(!base||!key)return [];
  try{
   const url=new URL('/rest/v1/rpc/everpath_observed_npcs',base);
   if(url.protocol!=='https:'||url.username||url.password)return [];
   const response=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({p_zone:zone}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(2500)});
   if(!response.ok)return [];
   const rows=await response.json();
   if(!Array.isArray(rows)||rows.length>1000)return [];
   return rows.filter(r=>positiveId(r?.id)&&typeof r.name==='string'&&r.name.trim()&&r.name.length<=180&&typeof r.zone==='string'&&r.zone.toLowerCase()===zone.toLowerCase()&&Number.isSafeInteger(r.observations)&&r.observations>0&&Number.isSafeInteger(r.lastObserved)&&r.lastObserved>0&&typeof r.vendor==='boolean'&&typeof r.trainer==='boolean').map(r=>{
    const roles=[...(r.vendor?['Vendor']:[]),...(r.trainer?['Trainer']:[])];
    const record={id:r.id,name:r.name,zone:r.zone,kind:r.vendor?'vendor':'NPC',roles,quests:[],coordinates:null,title:null,specialty:null,hasGossip:null,isVendor:r.vendor,seenInForever:true,source:'Everpath Explorer · observed interaction',observationCount:r.observations,lastObserved:r.lastObserved};
    return {...record,categories:npcCategories(record)};
   });
  }catch{return []}
 };
}
export function mergeObservedNpcResponse(saved,live){
 const {records:observations=[],...evidence}=saved;
 if(!observations.length)return {...live,databaseEvidence:evidence};
 const primary=Array.isArray(live.records)?live.records:[];
 const records=mergeNpcRecords(primary,observations);
 return {...live,records,partial:true,databaseEvidence:evidence,coverage:{...live.coverage,addonUnique:observations.length,addonAdded:records.length-primary.length,merged:records.length},sourceStatus:{...live.sourceStatus,everpathAddon:'observed-interactions'}};
}
export function createObservedServiceReader({env=process.env,send=fetch}={}){
 return async(kind,input)=>{
  if(!['vendor','trainer'].includes(kind)||!positiveId(input?.id)||!validZone(input.zone)||!input.zone.trim())return [];
  const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
  if(!base||!key)return [];
  try{
   const url=new URL('/rest/v1/rpc/everpath_observed_services',base);
   if(url.protocol!=='https:'||url.username||url.password)return [];
   const response=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({p_zone:input.zone,p_id:input.id,p_kind:kind}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(2500)});
   if(!response.ok)return [];
   const rows=await response.json();
   if(!Array.isArray(rows)||rows.length>1000)return [];
   const str=v=>typeof v==='string'&&v.trim()&&v.length<=180?v:null;
   const num=v=>Number.isSafeInteger(v)&&v>=0?v:null;
   return rows.filter(r=>r&&num(r.observedAt)>0&&(kind==='vendor'?positiveId(r.id):str(r.name))).map(r=>kind==='vendor'?{id:r.id,name:str(r.name)||'Item #'+r.id,observedPriceCopper:num(r.priceCopper),stack:positiveId(r.stack)?r.stack:null,extendedCost:typeof r.extendedCost==='boolean'?r.extendedCost:null,observedAt:r.observedAt,source:'Everpath Explorer'}:{name:str(r.name),rankText:str(r.rankText),observedCostCopper:num(r.costCopper),requiredLevel:num(r.requiredLevel),requiredSkill:str(r.requiredSkill),requiredSkillRank:num(r.requiredSkillRank),observedAt:r.observedAt,source:'Everpath Explorer'});
  }catch{return []}
 };
}
// Historical observations do not replace live prices, pagination, recipes or faction eligibility.
export function mergeServiceObservations(kind,saved,live){
 const {records=[],...evidence}=saved;
 if(!records.length)return {...live,databaseEvidence:evidence};
 const latest=new Map();
 for(const row of records){
  const key=kind==='vendor'?row.id+':'+row.stack+':'+row.extendedCost+':'+row.observedPriceCopper:row.name+':'+row.rankText+':'+row.requiredSkill+':'+row.requiredSkillRank+':'+row.observedCostCopper;
  if(!latest.has(key)||latest.get(key).observedAt<row.observedAt)latest.set(key,row);
 }
 const observations=[...latest.values()];
 // Keep live pagination intact: only expose historical extras in a distinct complete observation list.
 if(kind==='vendor'&&Array.isArray(live.items)){
  const currentIds=new Set(live.items.map(i=>i.id));
  const matches=new Map();
  for(const r of observations)if(currentIds.has(r.id)){
   const rows=matches.get(r.id)??[];rows.push(r);matches.set(r.id,rows);
  }
  live={...live,items:live.items.map(i=>matches.has(i.id)?{...i,addonObservations:matches.get(i.id)}:i)};
 }
 return {...live,databaseEvidence:evidence,[kind==='vendor'?'addonInventoryObservations':'addonTrainingObservations']:{records:observations,partial:true,priceBasis:'observed-not-base',source:'Everpath Explorer'},sourceStatus:{...live.sourceStatus,everpathAddon:'observed-interactions'}};
}
export function createObservedAtlasReader({env=process.env,send=fetch}={}){
 const string=v=>typeof v==='string'&&v.trim()&&v.length<=180?v:null;
 const number=v=>Number.isSafeInteger(v)&&v>=0?v:null;
 return async(kind,input)=>{
  if(!['quest','gathering','travel'].includes(kind)||!input||typeof input!=='object'||Array.isArray(input))return [];
  const zone=kind==='travel'||input.scope==='all'?null:input.zone||null;
  const id=kind==='quest'?input.id??null:null,profession=kind==='gathering'?input.profession:null;
  if(zone!==null&&!validZone(zone)||id!==null&&!positiveId(id)||kind==='gathering'&&!professions.has(profession))return [];
  const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
  if(!base||!key)return [];
  try{
   const url=new URL('/rest/v1/rpc/everpath_observed_atlas',base);
   if(url.protocol!=='https:'||url.username||url.password)return [];
   const response=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({p_kind:kind,p_zone:zone,p_id:id,p_profession:profession}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(2500)});
   if(!response.ok)return [];
   const rows=await response.json();
   if(!Array.isArray(rows)||rows.length>1000)return [];
   const result=[];
   for(const r of rows){
    if(!r||!string(r.zone)||!number(r.observedAt)||zone&&r.zone.toLowerCase()!==zone.toLowerCase())continue;
    if(kind==='gathering'){
     if(r.profession!==profession||!string(r.name))continue;
     result.push({name:r.name,zone:r.zone,profession,observedAt:r.observedAt,lootObserved:r.lootObserved===true,source:'Everpath Gathering',locationPrecision:'zone-only'});
    }else{
     if(!positiveId(r.id)||!positiveId(r.npcId)||!string(r.name)||!string(r.npcName)||id!==null&&r.id!==id)continue;
     result.push({id:r.id,name:r.name,npcId:r.npcId,npcName:r.npcName,zone:r.zone,observedAt:r.observedAt,...(kind==='quest'?{level:number(r.level),relation:'available-at-interaction',source:'Everpath Explorer'}:{source:'Everpath Flight',relation:'observed-flight-master'})});
    }
   }
   return result;
  }catch{return []}
 };
}
export function mergeAtlasObservations(kind,saved,live){
 const {records=[],...evidence}=saved;
 if(!records.length)return {...live,databaseEvidence:evidence};
 const latest=new Map();
 for(const r of records){
  const key=kind==='gathering'?r.profession+':'+r.zone+':'+r.name+':'+r.lootObserved:r.id+':'+r.npcId+':'+r.zone;
  if(!latest.has(key)||latest.get(key).observedAt<r.observedAt)latest.set(key,r);
 }
 const observations=[...latest.values()];
 // Only zone-level facts enter the catalog; do not infer exact coordinates, requirements or routes.
 if(kind==='quest'&&Array.isArray(live.quests)){
  const quests=[...live.quests],seen=new Set(quests.map(q=>q.id));
  for(const r of observations)if(!seen.has(r.id)){
   seen.add(r.id);quests.push({id:r.id,name:r.name,zone:r.zone,level:r.level,requiredLevel:null,side:'unknown',starts:[],ends:[],chain:{previous:[],next:[],questLine:null},coordinates:null,starterType:'npc',source:r.source,seenInForever:true});
  }
  live={...live,quests,partial:true};
 }
 if(kind==='gathering'&&Array.isArray(live.resources)){
  const norm=v=>String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const resources=[...live.resources];
  const seen=new Set(resources.flatMap(r=>(r.zones??[]).map(z=>norm(r.name)+':'+norm(z))));
  for(const r of observations){
   const key=norm(r.name)+':'+norm(r.zone);if(seen.has(key))continue;seen.add(key);
   resources.push({id:null,name:r.name,type:r.profession==='skinning'?'beasts':r.profession==='fishing'?'pools':'node',skill:null,skillScope:'resource',products:[],zones:[r.zone],positions:[],source:r.source});
  }
  live={...live,resources,partial:true};
 }
 const property={quest:'addonQuestObservations',gathering:'addonGatheringObservations',travel:'addonFlightObservations'}[kind];
 return {...live,databaseEvidence:evidence,[property]:{records:observations,partial:true,source:'first-party-addon'},sourceStatus:{...live.sourceStatus,everpathAddon:'observed-interactions'}};
}
// Only known availability failures may produce a partial response. Never suppress identity or input errors.
export const isAvailabilityFailure=error=>/^(?:FOREVERDB_API_KEY is missing|ForeverDB request limit reached|Detail lookup budget reached|Vendor and quest NPC lookups failed|upstream unavailable|(?:ForeverDB(?: [a-z-]+)?:? |Vendor lookup )HTTP (?:402|408|429|500|502|503|504)\b)/i.test(error?.message??'')||['TimeoutError','AbortError'].includes(error?.name)||['ENOTFOUND','ECONNREFUSED','ECONNRESET','ETIMEDOUT','UND_ERR_CONNECT_TIMEOUT'].includes(error?.cause?.code);
const unavailable={foreverdb:'unavailable',egLink:'unavailable'};
const emptyChain=()=>({previous:[],next:[],questLine:null});
export function recoverObservedService(kind,saved,error,input){
 if(!saved.records?.length||!isAvailabilityFailure(error))throw error;
 const base={partial:true,status:'addon-only',sourceStatus:unavailable};
 if(kind==='vendor'){
  const offset=input.offset??0;
  if(!positiveId(input.id)||!validZone(input.zone)||!input.zone.trim()||!Number.isSafeInteger(offset)||offset<0||offset>100000||offset%30||input.source!==undefined&&!['live','eg'].includes(input.source))throw error;
  return mergeServiceObservations(kind,saved,{...base,id:input.id,name:'',title:'',hasInventory:false,items:[],inventoryCount:0,offset,nextOffset:null,reputationFaction:null,source:'Everpath Explorer',sourceUrl:'https://foreverdb.net/npc/'+input.id});
 }
 if(kind==='trainer'){
  const offset=input.offset??0;
  if(!positiveId(input.id)||!validZone(input.zone)||!input.zone.trim()||!['alchemy','blacksmithing','enchanting','engineering','leatherworking','tailoring','herbalism','mining','skinning','cooking','first-aid','fishing'].includes(input.profession)||!Number.isSafeInteger(offset)||offset<0||offset>2000||offset%100)throw error;
  return mergeServiceObservations(kind,saved,{...base,profession:input.profession,ranks:[],recipes:[],offset,scanned:offset,total:null,nextOffset:null,sourceUrl:'https://foreverdb.net/profession/'+input.profession});
 }
 if(kind==='quest'){
  if(input.id!==undefined){
   const q=saved.records.find(r=>r.id===input.id);if(!q||!positiveId(input.id))throw error;
   return mergeAtlasObservations(kind,saved,{...base,quest:{id:q.id,name:q.name,zone:q.zone,level:q.level,requiredLevel:null,side:'unknown',starts:[],ends:[],chain:emptyChain(),knownInForever:true,source:q.source,sourceUrl:'https://foreverdb.net/quest/'+q.id}});
  }
  if(!validZone(input.zone)||!input.zone.trim())throw error;
  return mergeAtlasObservations(kind,saved,{...base,zone:input.zone,quests:[]});
 }
 if(kind==='gathering'){
  if(!professions.has(input.profession)||!validZone(input.zone??'')||input.mapId!=null&&(!Number.isSafeInteger(input.mapId)||input.mapId<1))throw error;
  return mergeAtlasObservations(kind,saved,{...base,resources:[],zones:[],ranges:[],liveAvailable:false,scope:{zone:input.zone??'',mapId:input.mapId??null}});
 }
 // Travel is a local route catalogue. Its failure must not manufacture routes from isolated NPC sightings.
 throw error;
}
// Bundle only eligible pairs; reuse the existing readers to validate and project both parts.
export function createAddonBundleReader({env=process.env,send=fetch,now=Date.now}={}){
 let retryAfter=0;
 return async(service,input,recordKind)=>{
  if(now()<retryAfter||!input||typeof input!=='object'||Array.isArray(input)||!services.has(service))return null;
  const zone=input.scope==='all'?null:input.zone??null;
  const id=['quest','vendor','trainer'].includes(service)?input.id??null:null;
  const profession=service==='gathering'?input.profession??null:null;
  if(zone!==null&&!validZone(zone)||id!==null&&!positiveId(id)||profession!==null&&!professions.has(profession))return null;
  let recordZone=recordKind==='travel'||input.scope==='all'?null:input.zone||null;
  if(recordKind==='npc'&&(!validZone(recordZone)||!recordZone.trim()))return null;
  if(['vendor','trainer'].includes(recordKind)){
   recordZone=input.zone;
   if(!positiveId(id)||!validZone(recordZone)||!recordZone.trim())return null;
  }
  if(recordKind==='gathering'&&!professions.has(profession)||recordZone!==null&&!validZone(recordZone))return null;
  const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
  if(!base||!key)return null;
  try{
   const url=new URL('/rest/v1/rpc/everpath_addon_bundle',base);
   if(url.protocol!=='https:'||url.username||url.password)return null;
   const response=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({p_service:service,p_zone:zone||null,p_id:id,p_profession:profession,p_record_kind:recordKind,p_record_zone:recordZone}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(2500)});
   if(!response.ok)throw Error('Bundle unavailable');
   const bundle=await response.json();
   if(!Array.isArray(bundle?.records)||bundle.records.length>1000)throw Error('Invalid bundle');
   const localSend=async url=>Response.json(url.pathname.endsWith('/everpath_addon_service_evidence')?bundle.evidence??null:bundle.records);
   const options={env,send:localSend};
   const evidence=await createAddonEvidenceReader(options)(service,input);
   if(!evidence)throw Error('Invalid bundle evidence');
   const records=recordKind==='npc'?await createObservedNpcReader(options)(input):['vendor','trainer'].includes(recordKind)?await createObservedServiceReader(options)(recordKind,input):await createObservedAtlasReader(options)(recordKind,input);
   return [evidence,records];
  }catch{retryAfter=now()+5000;return null}
 };
}

export function createAtlasDatabaseServices({routes,env=process.env,send=fetch}){
 const read=createAddonEvidenceReader({env,send});
 const bundle=createAddonBundleReader({env,send});
 const pair=async(kind,input,recordKind,legacy)=>await bundle(kind,input,recordKind)??await Promise.all([read(kind,input),legacy()]);
 const observedNpcs=createObservedNpcReader({env,send});
 const npcService=createDatabaseFirstService({read:async input=>{const [evidence,records]=await pair('npc',input,'npc',()=>observedNpcs(input));return evidence||records.length?{...(evidence??{status:'available',complete:false,reviewed:false,source:'first-party-addon'}),records}:null},fallback:routes.npcs,merge:mergeObservedNpcResponse,recover:(saved,error,input)=>{if(!saved.records?.length||!validZone(input.zone)||!input.zone.trim()||input.scope==='all'||!isAvailabilityFailure(error))throw error;return mergeObservedNpcResponse(saved,{zone:input.zone,records:[],partial:true,sourceStatus:{foreverdb:'unavailable',egLink:'unavailable'}})}});
 const observedServices=createObservedServiceReader({env,send});
 const wrapDetail=(kind,fallback)=>createDatabaseFirstService({read:async input=>{const [evidence,records]=await pair(kind,input,kind,()=>observedServices(kind,input));return evidence||records.length?{...(evidence??{status:'available',complete:false,reviewed:false,source:'first-party-addon'}),records}:null},fallback,merge:(saved,live)=>mergeServiceObservations(kind,saved,live),recover:(saved,error,input)=>recoverObservedService(kind,saved,error,input)});
 const observedAtlas=createObservedAtlasReader({env,send});
 const wrapAtlas=(kind,fallback)=>createDatabaseFirstService({read:async input=>{const [evidence,records]=await pair(kind,input,kind,()=>observedAtlas(kind,input));return evidence||records.length?{...(evidence??{status:'available',complete:false,reviewed:false,source:'first-party-addon'}),records}:null},fallback,merge:(saved,live)=>mergeAtlasObservations(kind,saved,live),recover:(saved,error,input)=>recoverObservedService(kind,saved,error,input)});
 const trainerList=createDatabaseFirstService({read:async input=>{
  const [evidence,npcs]=input.training===undefined||input.training==='all'?await pair('trainer',input,'npc',()=>observedNpcs(input)):[await read('trainer',input),[]];
  const records=npcs.filter(n=>n.roles.includes('Trainer'));
  return evidence||records.length?{...(evidence??{status:'available',complete:false,reviewed:false,source:'first-party-addon'}),records}:null;
 },fallback:routes.trainers,merge:mergeObservedNpcResponse,recover:(saved,error,input)=>{if(!saved.records?.length||!validZone(input.zone)||!input.zone.trim()||input.scope==='all'||!isAvailabilityFailure(error))throw error;return mergeObservedNpcResponse(saved,{zone:input.zone,records:[],partial:true,sourceStatus:{foreverdb:'unavailable',egLink:'unavailable'}})}});

 return {
  npcs:npcService,quests:wrapAtlas('quest',routes.quests),quest:wrapAtlas('quest',routes.quest),
  vendor:wrapDetail('vendor',routes.vendor),trainers:trainerList,trainer:wrapDetail('trainer',routes.trainer),
  gathering:wrapAtlas('gathering',routes.gathering),travel:wrapAtlas('travel',routes.travel)
 };
}
