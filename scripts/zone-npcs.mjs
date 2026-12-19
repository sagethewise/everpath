import {archiveFreshness} from './archive-freshness.mjs';
import {foreverFetch} from './forever-budget.mjs';
/** Local-only zone discovery. Secrets and raw upstream responses stay on the server. */
import {contacts,chain,vendorItem,questSide} from './atlas-fields.mjs';
import {npcCategories} from '../src/lib/atlas-categories.mjs';
const text=(v,n=180)=>typeof v==='string'?v.trim().slice(0,n):'';
const norm=v=>text(v).toLowerCase().replace(/[^a-z0-9]/g,'');
const numeric=v=>Number.isSafeInteger(Number(v))&&Number(v)>0?Number(v):null;
const entries=(v,key)=>Array.isArray(v)?v:Array.isArray(v?.[key])?v[key]:Array.isArray(v?.results)?v.results:[];
const zoneLabel=v=>text(typeof v==='string'?v:v?.name??v?.zoneName);
const zoneOf=v=>zoneLabel(v?.location?.zone??v?.position?.zone??v?.mapLocation?.zone)||zoneLabel(v?.zone??v?.zoneName);
function coordOf(v){const l=v?.location??v?.position??v?.mapLocation??v;if(v?.instance||l?.instance)return null;return typeof l?.x==='number'&&typeof l?.y==='number'&&Number.isFinite(l.x)&&Number.isFinite(l.y)&&l.x>=0&&l.x<=100&&l.y>=0&&l.y<=100?{x:l.x,y:l.y}:null}
const sources=v=>(Array.isArray(v)?v:v?[v]:[]).flatMap(s=>[s,...(Array.isArray(s?.others)?s.others:[])]);
const sourceLabel=v=>text(v?.source?.type??v?.source,80)||'ForeverDB.net';
const validZone=zone=>{if(typeof zone!=='string'||!zone.trim()||zone.length>90||/[^\w\s'’\-]/.test(zone))throw Error('Invalid zone');return zone.trim()};
export function summarizeZoneQuests(raw,zone){
 return entries(raw?.data??raw,'quests').filter(q=>numeric(q?.id)&&text(q.name)).map(q=>{
  const starts=contacts(q.starts),ends=contacts(q.ends);
  const local=starts.find(s=>norm(s.zone)===norm(zone)&&s.coordinates&&!s.instance);
  return {id:numeric(q.id),name:text(q.name),zone,level:typeof q.level==='number'?q.level:null,requiredLevel:typeof q.requiredLevel==='number'?q.requiredLevel:null,side:questSide(q.side),starts,ends,chain:chain(q.chain),coordinates:local?.coordinates??null,starterType:local?.type??starts[0]?.type??'',source:sourceLabel(local??q),seenInForever:q.seenInForever===true||local?.seenInForever===true};
 });
}
export function summarizeZoneNpcs(vendors,quests,zone){
 const results=new Map();
 const push=item=>{const key=String(item.id??norm(item.name)),old=results.get(key);if(!old){results.set(key,item);return}old.roles=[...new Set([...old.roles,...item.roles])];old.quests=[...new Map([...old.quests,...item.quests].map(q=>[`${q.role}:${q.id??q.name}`,q])).values()];old.coordinates??=item.coordinates;old.specialty??=item.specialty;old.title??=item.title;old.seenInForever||=item.seenInForever;if(item.kind==='vendor')old.kind='vendor'};
 for(const v of entries(vendors?.data??vendors,'vendors')){if(norm(zoneOf(v))!==norm(zone)||!text(v.name))continue;push({kind:'vendor',id:numeric(v.id),name:text(v.name),zone,coordinates:coordOf(v),source:sourceLabel(v),seenInForever:v.seenInForever===true,title:text(v.title,100)||null,specialty:text(v.vendorType??v.specialty??v.vendorCategory??v.category??v.tradeType??v.title,100)||null,roles:['Vendor'],quests:[],services:Array.isArray(v.services)?v.services.filter(s=>typeof s==='string').slice(0,15):[],hasGossip:typeof v.hasGossip==='boolean'?v.hasGossip:null});}
 for(const q of entries(quests?.data??quests,'quests'))for(const [field,role] of [['starts','Quest giver'],['ends','Quest turn-in']])for(const npc of sources(q?.[field])){if(npc?.type!=='npc'||norm(zoneOf(npc))!==norm(zone)||!text(npc.name))continue;push({kind:'quest NPC',id:numeric(npc.id),name:text(npc.name),zone,coordinates:coordOf(npc),source:sourceLabel(npc),seenInForever:npc.seenInForever===true,title:null,specialty:null,roles:[role],quests:text(q.name)&&numeric(q.id)?[{id:numeric(q.id),name:text(q.name),role}]:[],hasGossip:typeof npc.hasGossip==='boolean'?npc.hasGossip:null});}
 return [...results.values()].map(n=>({...n,categories:npcCategories(n)}));
}
export function createZoneQuestArchive({env=process.env,send=fetch}={}){
 return async zone=>{
  const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
  if(!base||!key)return null;
  try{
   const url=new URL('/rest/v1/rpc/everpath_zone_quest_archive',base);
   if(url.protocol!=='https:'||url.username||url.password)return null;
   const r=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({p_zone:validZone(zone)}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(2500)});
   if(!r.ok)return null;
   const b=await r.json();
   if(!Array.isArray(b?.records)||b.records.length>500||b.complete!==false)return null;
   const records=b.records.filter(q=>Number.isSafeInteger(q?.id)&&q.id>0&&text(q.name));
   if(!records.length)return null;
   return {records,oldestFetchedAt:typeof b.oldestFetchedAt==='string'?b.oldestFetchedAt:null,newestFetchedAt:typeof b.newestFetchedAt==='string'?b.newestFetchedAt:null,truncated:b.truncated===true};
  }catch{return null}
 };
}
export function createZoneRepository({env=process.env,fetchImpl=foreverFetch,now=Date.now,archive=createZoneQuestArchive({env})}={}){
 const cache=new Map(),pending=new Map();
 const get=async(type,zone)=>{
  zone=validZone(zone);
  const key=`${type}:${norm(zone)}`,old=cache.get(key);if(old&&now()-old.at<300000)return old.value;if(pending.has(key))return pending.get(key);
  const work=(async()=>{const saved=type==='quests'?await archive(zone):null;const combined=[];let complete=false,upstreamError=null;const archivePages=[];
   // Worker-managed quest records are the primary catalogue, even when coverage is partial.
   // The browser must not trigger pagination against the provider simply to refresh a saved zone.
   if(type==='quests'&&saved){
    const value={data:{quests:saved.records},complete:false,archivePages:[],archive:{count:saved.records.length,added:saved.records.length,oldestFetchedAt:saved.oldestFetchedAt,newestFetchedAt:saved.newestFetchedAt,truncated:saved.truncated,partial:true},upstreamAvailable:false};
    if(cache.size>100)cache.clear();cache.set(key,{at:now(),value});return value;
   }
   if(!env.FOREVERDB_API_KEY&&!saved)throw Error('FOREVERDB_API_KEY is missing');
   for(let page=0;env.FOREVERDB_API_KEY&&page<5;page++){
    const u=new URL(`https://foreverdb.net/api/v1/${type}`);u.searchParams.set('zone',zone);u.searchParams.set('limit','100');u.searchParams.set('offset',String(page*100));
    try{const r=await fetchImpl(u,{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json','User-Agent':'Everpath/2.6 (local companion)'},signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(r.status===429?'ForeverDB rate limit reached':`ForeverDB ${type}: HTTP ${r.status}`);const j=await r.json(),payload=j.data??j;if(!Array.isArray(payload)&&!Array.isArray(payload?.[type])&&!Array.isArray(payload?.results))throw Error('Unrecognized '+type+' response');const rows=entries(payload,type);combined.push(...rows);const freshness=archiveFreshness(r);if(freshness)archivePages.push(freshness);const total=Number(j?.meta?.total??j?.meta?.pagination?.total);if(rows.length<100||(Number.isFinite(total)&&combined.length>=total)){complete=true;break}}catch(e){upstreamError=e;if(!combined.length&&!saved)throw e;break}
   }
   const ids=new Set(combined.map(q=>Number(q.id)));const extra=(saved?.records??[]).filter(q=>!ids.has(q.id));
   const value={data:{[type]:[...combined,...extra]},complete:complete&&!extra.length,archivePages,archive:saved?{count:saved.records.length,added:extra.length,oldestFetchedAt:saved.oldestFetchedAt,newestFetchedAt:saved.newestFetchedAt,truncated:saved.truncated,partial:true}:null,upstreamAvailable:!upstreamError&&Boolean(env.FOREVERDB_API_KEY)};if(cache.size>100)cache.clear();cache.set(key,{at:now(),value});return value;
  })();pending.set(key,work);try{return await work}finally{pending.delete(key)}
 };return {get};
}
export function createZoneNpcService(options={}){const repo=options.repository??createZoneRepository(options),now=options.now??Date.now;return async zone=>{
 validZone(zone);const result=await Promise.allSettled([repo.get('vendors',zone),repo.get('quests',zone)]),vendors=result[0].status==='fulfilled'?result[0].value:null,quests=result[1].status==='fulfilled'?result[1].value:null;
 if(!vendors&&!quests)throw Error(options.env&&!options.env.FOREVERDB_API_KEY?'FOREVERDB_API_KEY is missing':'Vendor and quest NPC lookups failed');
 const records=summarizeZoneNpcs(vendors,quests,zone);return {zone,records,archive:quests?.archive??null,archivePages:[...(vendors?.archivePages??[]),...(quests?.archivePages??[])],coverage:{vendors:vendors?.data?.vendors?.length??0,quests:quests?.data?.quests?.length??0,vendorsComplete:vendors?.complete===true,questsComplete:quests?.complete===true},partial:!vendors||!quests||!vendors.complete||!quests.complete,checkedAt:new Date(now()).toISOString(),attributionUrl:'https://foreverdb.net',note:'Vendors and quest interactions only. General conversation is unknown unless explicitly reported.'};
}}
export function createZoneQuestService(options={}){const repo=options.repository??createZoneRepository(options);return async zone=>{validZone(zone);const raw=await repo.get('quests',zone);return {zone,quests:summarizeZoneQuests(raw,zone),partial:!raw.complete,archive:raw.archive,archivePages:raw.archivePages,status:raw.upstreamAvailable===false?'saved-archive':raw.archive?'live-with-archive':'available',checkedAt:new Date().toISOString(),attributionUrl:'https://foreverdb.net'}}}
export function createVendorService({env=process.env,fetchImpl=foreverFetch}={}){const cache=new Map();return async({id,zone,offset=0})=>{
 if(!Number.isSafeInteger(offset)||offset<0||offset>100000||offset%30)throw Error('Invalid inventory offset');
 validZone(zone);if(!Number.isSafeInteger(id)||id<1)throw Error('Invalid vendor ID');if(!env.FOREVERDB_API_KEY)throw Error('FOREVERDB_API_KEY is missing');
 const old=cache.get(id);let raw,freshness=null;if(old&&Date.now()-old.at<300000){raw=old.raw;freshness=old.freshness;}else{const r=await fetchImpl(new URL(`https://foreverdb.net/api/v1/vendors/${id}`),{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json','User-Agent':'Everpath/2.6 (local companion)'},signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(`Vendor lookup HTTP ${r.status}`);const j=await r.json();raw=j.data??j;if(Number(raw.id)!==id)throw Error('Vendor identity mismatch');if(cache.size>=100)cache.clear();freshness=archiveFreshness(r);cache.set(id,{raw,freshness,at:Date.now()})}
 if(norm(zoneOf(raw))!==norm(zone))throw Error('Vendor zone mismatch');
 const all=entries(raw.sells,'items');
 return {id,archiveFreshness:freshness,name:text(raw.name),title:text(raw.title),hasInventory:Array.isArray(raw.sells)||Array.isArray(raw.sells?.items),items:all.slice(offset,offset+30).map(vendorItem).filter(Boolean),inventoryCount:all.length,offset,nextOffset:offset+30<all.length?offset+30:null,partial:false,reputationFaction:typeof raw.reputationFaction==='object'&&raw.reputationFaction?{id:numeric(raw.reputationFaction.id),name:text(raw.reputationFaction.name)}:null,source:sourceLabel(raw),seenInForever:typeof raw.seenInForever==='boolean'?raw.seenInForever:null,sourceUrl:`https://foreverdb.net/npc/${id}`};
}}
export function localEndpoint(server,path,handle){server.middlewares.use(path,async(req,res)=>{
 res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','private, no-store');if(req.method!=='POST'){res.statusCode=405;res.end(JSON.stringify({error:'POST required'}));return}
 const host=String(req.headers.host||'');let trusted=false;try{const o=new URL(String(req.headers.origin||''));trusted=/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)&&o.protocol==='http:'&&o.host===host}catch{}if(!trusted){res.statusCode=403;res.end(JSON.stringify({error:'Local origin required'}));return}if(!String(req.headers['content-type']||'').startsWith('application/json')){res.statusCode=415;res.end(JSON.stringify({error:'JSON required'}));return}
 try{let body='';for await(const chunk of req){body+=chunk.toString();if(body.length>512)throw Error('Request too large')}res.end(JSON.stringify(await handle(JSON.parse(body))))}catch(e){const message=e instanceof Error?e.message:'Zone lookup failed';res.statusCode=/^(Invalid|Request too large)/.test(message)?400:502;res.end(JSON.stringify({error:message}))}
 })}
export function zoneNpcsPlugin(){return {name:'everpath-zone-discovery',apply:'serve',configureServer(server){if(typeof process.loadEnvFile==='function')try{process.loadEnvFile('.env')}catch{}const options={env:{...process.env}},repository=createZoneRepository(options),npcs=createZoneNpcService({...options,repository}),quests=createZoneQuestService({...options,repository}),vendor=createVendorService(options);localEndpoint(server,'/__everpath/zone-npcs',b=>npcs(b.zone));localEndpoint(server,'/__everpath/zone-quests',b=>quests(b.zone));localEndpoint(server,'/__everpath/vendor',vendor)}}}
