import {egWorld,observedNpcs,observedQuests,mergeNpcRecords,mergeQuestRecords,observedVendor,observedGathering,travelData,hunterPetData,departureReference} from './world-data.mjs';
import {foreverFetch} from './forever-budget.mjs';
import {localEndpoint} from './zone-npcs.mjs';
import report from '../src/data/data-coverage.json' with {type:'json'};
const matches=(a,b)=>String(a??'').toLowerCase().replace(/[^a-z0-9]/g,'')===String(b??'').toLowerCase().replace(/[^a-z0-9]/g,'');
const validZone=z=>{if(typeof z!=='string'||z.length>90||/[^\w\s'’\-]/.test(z))throw Error('Invalid zone');return z};
const errorState=e=>/402|429|budget|limit/i.test(e.message)?'limited':/KEY|configured|missing/i.test(e.message)?'not-configured':'unavailable';
export function safeSourceDiagnostic(error){const status=errorState(error),providerStatus=Number(/HTTP (\d{3})/.exec(error.message??'')?.[1])||null;const code=String(error?.cause?.code??'');return {status,providerStatus,...(error.providerCode?{providerCode:error.providerCode}:{}),...(error.responseKind?{responseKind:error.responseKind}:{}),reason:providerStatus?'upstream-http':error?.name==='TimeoutError'?'timeout':['ENOTFOUND','ECONNREFUSED','ECONNRESET','ETIMEDOUT','UND_ERR_CONNECT_TIMEOUT'].includes(code)?code:error?.name==='SyntaxError'?'invalid-json':'source-unavailable'}}
// Cache the source catalog independently of route query parameters.
export function createTravelReferenceReader({env=process.env,send=fetch,now=Date.now}={}){
 const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
 let saved=null,until=0,pending=null;
 return async()=>{
  if(!base||!key)return null;
  if(now()<until)return saved;
  if(pending)return pending;
  pending=(async()=>{
   try{
    const url=new URL('/rest/v1/rpc/everpath_travel_openmap_read',base);
    if(url.protocol!=='https:'||url.username||url.password)return null;
    const response=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:'{}',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(2500)});
    if(!response.ok)return null;
    const raw=await response.text();if(Buffer.byteLength(raw)>1000000)return null;
    const b=JSON.parse(raw);
    if(b?.source?.name!=='OpenMap client data tables'||b.source.commit!==departureReference.source.commit||b.source.build!==departureReference.source.build||b.source.flightBuild!==departureReference.source.flightBuild||b.source.license!=='MIT')return null;
    const {flightIdentities:n,flightPaths:r,services:t}=b;
    if(!Array.isArray(n)||!Array.isArray(r)||!Array.isArray(t)||n.length!==departureReference.flightIdentities.length||r.length!==departureReference.flightPaths.length||t.length!==departureReference.services.length)return null;
    // This RPC serves the pinned import; reject unexpected content instead of mixing builds.
    const same=(a,b)=>{const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;return JSON.stringify(canonical(a))===JSON.stringify(canonical(b))};
    const exact=(a,b,key)=>{const m=new Map(b.map(v=>[key(v),v]));return new Set(a.map(key)).size===a.length&&a.every(v=>m.has(key(v))&&same(v,m.get(key(v))))};
    if(!exact(n,departureReference.flightIdentities,v=>v.id)||!exact(r,departureReference.flightPaths,v=>v.from+':'+v.to)||!exact(t,departureReference.services,v=>v.id))return null;
    return {...departureReference,source:b.source,flightIdentities:n,flightPaths:r,services:t};
   }catch{return null}
  })().then(value=>{saved=value;until=now()+(value?300000:15000);return value}).finally(()=>{pending=null});
  return pending;
 };
}

// Pinned EG Link import: preserve original array order (route ties must not change).
export function bundledTravelObservations(){
 const portals=[...new Map(egWorld.trainers.flatMap(t=>t.lessons.filter(l=>/^Portal: /.test(l.name)).map(l=>[l.id,{...l,destination:l.name.slice(8),requiredLevel:l.level,originKind:'mage-created',sourceUrl:egWorld.source}]))).values()];
 return {...egWorld.flights,portals};
}
export function createTravelObservationReader({env=process.env,send=fetch,now=Date.now}={}){
 const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
 let saved=null,until=0,pending=null;
 const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
 const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
 const match=(actual,expected,keyOf)=>{
  if(!Array.isArray(actual)||actual.length!==expected.length)return null;
  const m=new Map(actual.map(v=>[keyOf(v),v]));
  if(m.size!==actual.length||!expected.every(v=>m.has(keyOf(v))&&same(v,m.get(keyOf(v)))))return null;
  return expected.map(v=>m.get(keyOf(v)));
 };
 return async()=>{
  if(!base||!key)return null;
  if(now()<until)return saved;
  if(pending)return pending;
  pending=(async()=>{
   try{
    const url=new URL('/rest/v1/rpc/everpath_travel_eg_link_read',base);
    if(url.protocol!=='https:'||url.username||url.password)return null;
    const response=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:'{}',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(2500)});
    if(!response.ok)return null;
    const raw=await response.text();if(Buffer.byteLength(raw)>1000000)return null;
    const b=JSON.parse(raw),source=b?.source;
    if(source?.commit!==egWorld.upstreamCommit||source.url!==egWorld.source||source.license!==egWorld.license||source.product!==egWorld.product||source.generatedAt!==egWorld.generatedAt||!same(source.builds,egWorld.builds))return null;
    const local=bundledTravelObservations();
    const masters=match(b.masters,local.masters,v=>v.id),routes=match(b.routes,local.routes,v=>v.key),teleports=match(b.teleports,local.teleports,v=>v.id),portals=match(b.portals,local.portals,v=>v.id);
    if(!masters||!routes||!teleports||!portals)return null;
    return {masters,routes,teleports,portals:portals.map(({id,name,destination,requiredLevel,build,originKind,sourceUrl})=>({id,name,destination,requiredLevel,build,originKind,sourceUrl}))};
   }catch{return null}
  })().then(value=>{saved=value;until=now()+(value?300000:15000);return value}).finally(()=>{pending=null});
  return pending;
 };
}

// First-party snapshots are character-scoped evidence, not universal fares or unlocked routes.
export function resolveAddonFlightEvidence(rows,reference,observations){
 const ids=new Set(reference.flightIdentities.map(n=>n.id)), masters=new Map(observations.masters.map(m=>[m.node,m]));
 const integer=n=>Number.isSafeInteger(n)&&n>0;
 const str=s=>typeof s==='string'&&s.trim()&&s.length<=180;
 const latest=new Map();
 for(const r of rows??[]){
  if(!r||!integer(r.nodeId)||!ids.has(r.nodeId)||!integer(r.npcId)||!str(r.npcName)||!str(r.zone)||r.build!=='71346'||!integer(r.observedAt)||!['Alliance','Horde'].includes(r.faction)||!Array.isArray(r.destinations)||r.destinations.length>500)continue;
  const master=masters.get(r.nodeId);
  if(master&&master.id!==r.npcId)continue;
  const key=r.nodeId+':'+r.npcId+':'+r.faction;
  if(latest.has(key)&&latest.get(key).observedAt>=r.observedAt)continue;
  const destinations=[];
  for(const d of r.destinations){
   if(!d||!ids.has(d.nodeId)||d.nodeId===r.nodeId||!['direct','connecting'].includes(d.connection)||!Array.isArray(d.legs)||!d.legs.length||d.legs.length>70)continue;
   if(d.connection==='direct'&&d.legs.length!==1||d.connection==='connecting'&&d.legs.length<2)continue;
   let cursor=r.nodeId;const seen=new Set([cursor]);let valid=true;
   for(const l of d.legs){if(!l||l.fromNodeId!==cursor||!ids.has(l.toNodeId)||seen.has(l.toNodeId)){valid=false;break}cursor=l.toNodeId;seen.add(cursor)}
   if(!valid||cursor!==d.nodeId)continue;
   destinations.push({nodeId:d.nodeId,connection:d.connection,legs:d.legs.map(l=>({fromNodeId:l.fromNodeId,toNodeId:l.toNodeId})),observedCostCopper:Number.isSafeInteger(d.costCopper)&&d.costCopper>=0?d.costCopper:null});
  }
  latest.set(key,{nodeId:r.nodeId,npcId:r.npcId,npcName:r.npcName,zone:r.zone,build:r.build,observedAt:r.observedAt,faction:r.faction,destinations,scope:'character-visible',priceBasis:'observed-character-only'});
 }
 return [...latest.values()];
}
export function createAddonFlightSnapshotReader({env=process.env,send=fetch,now=Date.now}={}){
 const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
 let saved=null,until=0,pending=null;
 return async()=>{
  if(!base||!key)return null;
  if(now()<until)return saved;
  if(pending)return pending;
  pending=(async()=>{try{
   const url=new URL('/rest/v1/rpc/everpath_addon_flight_snapshots_read',base);
   if(url.protocol!=='https:'||url.username||url.password)return null;
   const res=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:'{}',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(2500)});
   if(!res.ok)return null;
   const raw=await res.text();if(Buffer.byteLength(raw)>1000000)return null;
   const rows=JSON.parse(raw);return Array.isArray(rows)&&rows.length<=500?rows:null;
  }catch{return null}})().then(value=>{saved=value;until=now()+(value?300000:15000);return value}).finally(()=>{pending=null});
  return pending;
 };
}

export function cumulativeRoutes({env=process.env,npcs,quests,vendor,trainers,quest,gathering,fetchImpl=foreverFetch,travelReferenceRead=createTravelReferenceReader({env}),travelObservationRead=createTravelObservationReader({env}),addonFlightRead=createAddonFlightSnapshotReader({env})}){
 const withSource=async(remote,local,merge,key)=>{let response=null,reason=null;try{response=await remote()}catch(e){reason=errorState(e)}const records=merge(response?.[key]??[],local);if(!response&&!local.length&&reason==='not-configured')throw Error('FOREVERDB_API_KEY is missing');return {...response,[key]:records,partial:true,snapshotAt:egWorld.generatedAt,sourceStatus:{foreverdb:response?(response.status??'available'):reason,egLink:'saved-observations'},coverage:{...response?.coverage,foreverdbReturned:response?.[key]?.length??0,egLinkReturned:local.length,merged:records.length,upstreamComplete:response?.partial===false},attributionUrl:'https://foreverdb.net',sourceUrl:egWorld.source}};
 return {
  npcs:async b=>{validZone(b.zone);return {...await withSource(()=>npcs(b.zone),observedNpcs(b.scope==='all'?'':b.zone),mergeNpcRecords,'records'),zone:b.zone}},
  quests:async b=>{validZone(b.zone);return {...await withSource(()=>quests(b.zone),observedQuests(b.scope==='all'?'':b.zone),mergeQuestRecords,'quests'),zone:b.zone}},
  trainers:async b=>{validZone(b.zone??'');const training=b.training??'all';if(!['all','class','weapon','alchemy','blacksmithing','enchanting','engineering','leatherworking','tailoring','herbalism','mining','skinning','cooking','first-aid','fishing','lockpicking'].includes(training))throw Error('Invalid training profession');const local=observedNpcs(b.scope==='all'?'':b.zone??'',training).filter(n=>n.roles.some(r=>/trainer/i.test(r)));return {...await withSource(()=>training==='class'||training==='weapon'?Promise.resolve({records:[],status:'not-supported-by-this-provider'}):trainers({...b,zone:b.scope==='all'?'':b.zone,training:training==='lockpicking'?'all':training}),local,(a,c)=>mergeNpcRecords(a.filter(n=>training==='class'||training==='weapon'?n.trainingKind===training:training==='lockpicking'?(n.trainingSlugs??[]).includes(training):true),c),'records'),zone:b.zone??''}},
  vendor:async b=>{if(b.source!==undefined&&!['live','eg'].includes(b.source))throw Error('Invalid inventory source');const saved=observedVendor(b);if(b.source==='eg')return saved??{id:b.id,name:'',title:'',hasInventory:false,inventoryCount:0,items:[],offset:b.offset??0,nextOffset:null,partial:true,reputationFaction:null,source:'EG Link · no saved inventory observation',sourceUrl:egWorld.source};let live;try{live=await vendor(b)}catch(e){if(!saved)throw e;return {...saved,sourceStatus:{foreverdb:errorState(e),egLink:'saved-observations'}}}if(!saved)return live;return {...live,observedInventory:saved,sourceStatus:{foreverdb:'available',egLink:'saved-observations'}}},
  quest:async b=>{if(!Number.isSafeInteger(b.id)||b.id<1)throw Error('Invalid quest ID');const saved=egWorld.quests.find(q=>q.id===b.id);let live;try{live=await quest(b)}catch(e){if(!saved)throw e;return {quest:{...saved,zone:saved.starts[0]?.zone??saved.ends[0]?.zone??saved.catalogZone??'',knownInForever:saved.observed===false?null:true,source:saved.observed===false?'EG Link · client definition; availability unconfirmed':'EG Link · observed quest interaction',sourceUrl:egWorld.source},sourceStatus:{foreverdb:errorState(e),egLink:'saved-observations'}}}return saved?{...live,quest:mergeQuestRecords([live.quest],[saved])[0]}:live},
  gathering:async b=>{const value=await gathering(b.profession,b.zone??'',b.mapId??null),extra=observedGathering(b.profession,b.zone??'');return {...value,resources:[...(value.resources??[]),...extra.map(r=>({...r,name:`${r.name} · EG observation`}))],snapshotAt:egWorld.generatedAt,sourceStatus:{foreverdb:value.liveAvailable?'available':value.fallbackReason??value.status,egLink:'saved-observations'},partial:true}},
  observedTrainer:async b=>{if(!Number.isSafeInteger(b.id)||b.id<1)throw Error('Invalid trainer ID');return {record:egWorld.trainers.find(t=>t.id===b.id)??null}},
  travel:async b=>{const [reference,observations,snapshots]=await Promise.all([travelReferenceRead(),travelObservationRead(),addonFlightRead()]);const ref=reference??departureReference,obs=observations??egWorld.flights;const evidence=resolveAddonFlightEvidence(snapshots,ref,obs);return {...travelData(b,ref,obs),...(evidence.length?{addonFlightSnapshots:{records:evidence,partial:true,source:'first-party-addon'}}:{}),travelCatalogStorage:reference?'supabase':'bundled-fallback',travelObservationStorage:observations?'supabase':'bundled-fallback'}},hunterPets:async b=>hunterPetData(b),
  coverage:async b=>{
   if(b.live!==undefined&&typeof b.live!=='boolean')throw Error('Invalid live audit');
   let sourceCheck=null;
   if(b.live){if(!env.FOREVERDB_API_KEY)sourceCheck={status:'not-configured',totals:null};else try{const r=await fetchImpl('https://foreverdb.net/api/v1/meta',{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json','User-Agent':'Everpath-Data-Coverage/1.0'},signal:AbortSignal.timeout(15000)});if(!r.ok){const failure=Error(`ForeverDB HTTP ${r.status}`),kind=r.headers?.get?.('content-type')??'';failure.responseKind=kind.includes('json')?'json':kind.includes('html')?'html':'other';if(failure.responseKind==='json'){try{const body=await r.json(),code=typeof body.error==='string'?body.error:body.error?.code??body.code;if(['invalid_api_key','unauthorized','forbidden','key_disabled','subscription_required','rate_limited','origin_not_allowed','not_allowed','access_denied','api_access_not_approved'].includes(code))failure.providerCode=code}catch{}}throw failure}const j=await r.json(),d=j.data??{},totals={};const collect=(value,prefix='')=>{for(const [k,v]of Object.entries(value??{})){if(!/^[a-zA-Z][a-zA-Z0-9_]{0,50}$/.test(k))continue;if(typeof v==='number'&&Number.isFinite(v)&&v>=0)totals[prefix+k]=v;else if(!prefix&&v&&typeof v==='object'&&!Array.isArray(v))collect(v,k+'.')}};collect(d);sourceCheck={status:'available',build:typeof j.meta?.build==='string'?j.meta.build:null,checkedAt:new Date().toISOString(),totals}}catch(e){sourceCheck={...safeSourceDiagnostic(e),totals:null}}}
   return {...report,configured:{foreverdb:Boolean(env.FOREVERDB_API_KEY),blizzard:Boolean(env.BLIZZARD_CLIENT_ID&&env.BLIZZARD_CLIENT_SECRET)},sourceCheck};
  }
 };
}
export function completenessPlugin(){return {name:'everpath-data-completeness',apply:'serve',async configureServer(server){
 if(typeof process.loadEnvFile==='function')try{process.loadEnvFile('.env')}catch{}
 const {createServerRoutes}=await import('./server-routes.mjs');const routes=createServerRoutes({env:{...process.env}});
 for(const name of ['zone-npcs','zone-quests','vendor','trainers','quest-detail','gathering','travel','hunter-pets','coverage','observed-trainer','addon-coverage'])localEndpoint(server,`/__everpath/${name}`,routes.get(name));
}}}
