import {createProviderArchiveReader} from './provider-archive-reader.mjs';
import {foreverFetch} from './forever-budget.mjs';
/** Documented item + vendor endpoints. No guessed mount/pet API or full-vendor scan. */
import reference from '../src/data/mount-acquisition-reference.json' with {type:'json'};
const text=(v,max=180)=>typeof v==='string'?v.trim().slice(0,max):null;
const int=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?v:null;
const positive=v=>int(v)!==null&&v>0;
const list=(v,key)=>Array.isArray(v)?v:Array.isArray(v?.[key])?v[key]:[];
const same=(a,b)=>String(a??'').toLowerCase().replace(/[^a-z0-9]/g,'')===String(b??'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function acquisitionLeads(data){
 const out=[];
 for(const [field,method,type] of [['droppedBy','Drop','npc'],['dropsFrom','Drop','npc'],['rewardFrom','Quest reward','quest'],['questRewards','Quest reward','quest']])for(const row of list(data?.[field]).slice(0,15)){
  if(!row||!text(row.name))continue;const id=int(row.id??row.npcId??row.questId);if(!positive(id))continue;
  out.push({id,name:text(row.name),method,type,zone:text(row.zone?.name??row.zone??row.location?.zone),seenInForever:typeof row.seenInForever==='boolean'?row.seenInForever:null,sourceLabel:text(row.source?.type??row.source)||'ForeverDB item relationship',sourceUrl:`https://foreverdb.net/${type==='quest'?'quest':'npc'}/${id}`});
 }return out;
}
export function normalizeAcquisitionItem(raw){
 const data=raw?.data??raw;if(!data||!positive(data.id)||!text(data.name))return null;
 return {id:data.id,name:text(data.name),requiredLevel:int(data.requiredLevel??data.required_level??data.minLevel),binding:text(data.binding?.name??data.binding??data.bind),newInForever:typeof data.newInForever==='boolean'?data.newInForever:null,quality:text(data.quality?.name??data.quality),status:raw.dataSource==='supabase-provider-archive'?'saved-archive':'live-api',sourceUrl:`https://foreverdb.net/item/${data.id}`,sources:[],leads:acquisitionLeads(data),checkedAt:raw.savedAt??new Date().toISOString()};
}
export function vendorPurchase(raw,itemId){
 const vendor=raw?.data??raw;if(!positive(vendor?.id)||!text(vendor.name))return null;
 const sold=list(vendor.sells).find(i=>i&&(i.itemId??i.item?.id)===itemId);if(!sold)return null;
 const coordinates=vendor.location??vendor;
 const coordinate=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100?v:null;
 return {vendorId:vendor.id,name:text(vendor.name),zone:text(vendor.zone?.name??vendor.zone??vendor.location?.zone),priceCopper:int(sold.price),stack:int(sold.stack),pricePerItemCopper:int(sold.pricePerItem),seenInForever:typeof sold.seenInForever==='boolean'?sold.seenInForever:typeof vendor.seenInForever==='boolean'?vendor.seenInForever:null,sourceLabel:text(vendor.source)||'ForeverDB vendor inventory',sourceKind:raw.dataSource==='supabase-provider-archive'?'saved-archive':'live-api',x:coordinate(coordinates.x),y:coordinate(coordinates.y),limited:sold.limited===true,costs:Array.isArray(sold.costs)?sold.costs.slice(0,10).map(c=>({name:text(c.name??c.currency?.name??c.item?.name),quantity:int(c.quantity??c.count??c.amount)})):[]};
}
export function createAcquisitionService({env=process.env,fetchImpl=foreverFetch,now=Date.now,archiveReader=createProviderArchiveReader({env})}={}){
 const cache=new Map(),pending=new Map();
 async function get(path,params={}){
  const u=new URL('https://api.foreverdb.net'+path);for(const [k,v] of Object.entries(params))u.searchParams.set(k,String(v));
  const cacheKey=u.href,old=cache.get(cacheKey);if(old&&now()-old.at<300000)return old.value;if(pending.has(cacheKey))return pending.get(cacheKey);
  const work=(async()=>{const archived=await archiveReader(path.replace(/^\/api\/v1\//,''),params);if(archived){if(cache.size>=100)cache.clear();cache.set(cacheKey,{at:now(),value:archived});return archived;}if(!env.FOREVERDB_API_KEY)throw Error('Local ForeverDB connection is not configured. The saved acquisition reference remains available.');const r=await fetchImpl(u,{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json','User-Agent':'Everpath/2.5 (local companion)'},redirect:'error',signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error(r.status===429?'ForeverDB rate limit reached; try again later.':`ForeverDB lookup unavailable (HTTP ${r.status}).`);
   const json=await r.json();if(cache.size>=100)cache.clear();cache.set(cacheKey,{at:now(),value:json});return json;
  })();pending.set(cacheKey,work);try{return await work}finally{pending.delete(cacheKey)}
 }
 return async (body,seeds=[])=>{
  if(body?.action==='search'){
   const q=text(body.q,100);if(!q||q.length<3)throw Error('Invalid item search; enter at least 3 characters.');
   const raw=await get('/api/v1/items',{q,limit:25});
   return {items:list(raw.data,'items').map(v=>({id:int(v.id),name:text(v.name)})).filter(v=>positive(v.id)&&v.name),attributionUrl:'https://foreverdb.net',complete:!(raw.meta?.next)};
  }
  if(body?.action!=='detail'||!positive(body.itemId)||body.itemId>100000000)throw Error('Invalid item ID');
  const raw=await get(`/api/v1/items/${body.itemId}`),item=normalizeAcquisitionItem(raw);
  if(!item||item.id!==body.itemId)throw Error('Item identity did not match the requested ID.');
  const data=raw.data??raw,reported=[...list(data.soldBy),...list(data.vendors)];let partial=false;
  const vendors=new Set(reported.filter(v=>v&&typeof v==='object').map(v=>v.id??v.vendorId).filter(positive));
  // A known source may seed one exact seller search. Do not infer sellers from item names.
  if(body.itemId===reference.id&&seeds.length===0){try{const candidates=await get('/api/v1/vendors',{q:reference.sources[0].name,limit:25});for(const v of list(candidates.data,'vendors'))if(v&&same(v.name,reference.sources[0].name)&&same(v.zone?.name??v.zone,reference.sources[0].zone)&&positive(v.id))vendors.add(v.id)}catch{partial=true}}
  // Only server-owned contacts can seed a lookup. Every returned inventory must contain the exact item ID.
  for(const seed of seeds.slice(0,2)){if(!seed||seed.type==='boss')continue;
   if(positive(seed.id??seed.vendorId)){vendors.add(seed.id??seed.vendorId);continue}
   if(!text(seed.name)||!text(seed.zone))continue;
   try{const found=await get('/api/v1/vendors',{q:seed.name,zone:seed.zone,limit:25});for(const v of list(found.data,'vendors'))if(same(v?.name,seed.name)&&same(v?.zone?.name??v?.zone,seed.zone)&&positive(v.id))vendors.add(v.id)}catch{partial=true}
  }
  if(vendors.size>3)partial=true;
  const requestedVendors=[...vendors].slice(0,3),responses=await Promise.allSettled(requestedVendors.map(id=>get(`/api/v1/vendors/${id}`)));
  for(const [index,response] of responses.entries()){if(response.status==='rejected'){partial=true;continue}if((response.value.data??response.value)?.id!==requestedVendors[index]){partial=true;continue}const purchase=vendorPurchase(response.value,body.itemId);if(purchase){const seed=seeds.find(s=>(s.id??s.vendorId)===purchase.vendorId||same(s.name,purchase.name));if(seed?.zone&&!same(seed.zone,purchase.zone)){partial=true;continue}item.sources.push(purchase)}}
  return {item,partial,inspectedVendors:Math.min(vendors.size,3),message:item.sources.length?'Purchase sources matched by exact item ID.':'No purchase source was exposed in the inspected API records. This does not prove the item is unobtainable.',attributionUrl:'https://foreverdb.net'};
 };
}
export function collectionAcquisitionPlugin(){return {name:'everpath-acquisition',apply:'serve',configureServer(server){
 if(typeof process.loadEnvFile==='function')try{process.loadEnvFile('.env')}catch{}
 const handle=createAcquisitionService({env:{...process.env}});
 server.middlewares.use('/__everpath/acquisition',async(req,res)=>{
  res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','private, no-store');
  if(req.method!=='POST'){res.statusCode=405;res.end(JSON.stringify({error:'POST required'}));return}
  const host=String(req.headers.host||'');let trusted=false;try{const u=new URL(req.headers.origin||'');trusted=/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)&&u.protocol==='http:'&&u.host===host}catch{}
  if(!trusted){res.statusCode=403;res.end(JSON.stringify({error:'Local origin required'}));return}
  if(!String(req.headers['content-type']||'').startsWith('application/json')){res.statusCode=415;res.end(JSON.stringify({error:'JSON required'}));return}
  try{let buffer='';for await(const chunk of req){buffer+=String(chunk);if(buffer.length>512)throw Error('Invalid request size')}res.end(JSON.stringify(await handle(JSON.parse(buffer))))}
  catch(error){const message=error instanceof Error?error.message:'Acquisition lookup unavailable';res.statusCode=/^Invalid/.test(message)?400:502;res.end(JSON.stringify({error:message}))}
 });
}}}
