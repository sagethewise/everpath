import {archiveFreshness} from './archive-freshness.mjs';
import {foreverFetch} from './forever-budget.mjs';
import {localEndpoint} from './zone-npcs.mjs';
import {text,num,id,list,norm,name,zoneName,source,contact,items,costs,normalizeQuest,rank,recipeForTrainer} from './atlas-fields.mjs';
const SLUGS=new Set(['alchemy','blacksmithing','enchanting','engineering','leatherworking','tailoring','herbalism','mining','skinning','cooking','first-aid','fishing']);
function validId(v){if(!id(v)||v>100000000)throw Error('Invalid resource ID');return v;}
function validZone(v){if(typeof v!=='string'||!v.trim()||v.length>90||/[^\w\s'’\-]/.test(v))throw Error('Invalid zone');return v;}
export function createDetailClient({env=process.env,fetchImpl=foreverFetch,now=Date.now,archiveEnabled=false}={}){
 const cache=new Map(),pending=new Map();let blockedUntil=0;const recent=[];
 return async function get(path,params={}){
  if(!env.FOREVERDB_API_KEY&&!archiveEnabled)throw Error('FOREVERDB_API_KEY is missing');
  if(!/^(quests\/\d+|items\/\d+|professions\/[a-z-]+|changes-seen|merchants-favor)$/.test(path))throw Error('Invalid detail resource');
  const u=new URL('https://foreverdb.net/api/v1/'+path);for(const [k,v]of Object.entries(params))u.searchParams.set(k,String(v));
  const key=u.href,old=cache.get(key);if(old&&now()-old.at<300000)return old.value;if(pending.has(key))return pending.get(key);
  if(now()<blockedUntil)throw Error('ForeverDB request limit reached; retry later');
  while(recent.length&&recent[0]<=now()-60000)recent.shift();if(recent.length>=20)throw Error('Detail lookup budget reached; retry in a minute');recent.push(now());
  const work=(async()=>{const r=await fetchImpl(u,{headers:{...(env.FOREVERDB_API_KEY?{'X-API-Key':env.FOREVERDB_API_KEY}:{}),Accept:'application/json','User-Agent':'Everpath/2.10 (local companion)'},signal:AbortSignal.timeout(15000)});
   if(!r.ok){if(r.status===402||r.status===429)blockedUntil=now()+Math.max(60000,Math.min(300000,Number(r.headers?.get?.('Retry-After'))*1000||60000));throw Error(`ForeverDB HTTP ${r.status}`)}
   const j=await r.json();j.archiveFreshness=archiveFreshness(r);if(cache.size>=150)cache.delete(cache.keys().next().value);cache.set(key,{at:now(),value:j});return j;
  })();pending.set(key,work);try{return await work}finally{pending.delete(key)}
 };
}
export function normalizeChanges(raw,kind,entityId){
 const d=raw?.data??raw,rows=Array.isArray(d)?d:list(d?.changes),matching=rows.filter(v=>{
  if(!v||typeof v!=='object')return false;
  const actualKind=text(v.kind??v.entity?.type).toLowerCase();if(actualKind&&actualKind!==kind)return false;
  const candidate=v[`${kind}Id`]??v.entityId??v.entity?.id??v.subject?.id; // change.id is an event, not an entity ID
  return id(candidate)===entityId;
 });
 const scalar=v=>typeof v==='number'||typeof v==='boolean'?String(v):text(v,200);
 return {supported:Array.isArray(d)||Array.isArray(d?.changes),changes:matching.slice(0,15).map(v=>({name:name(v),summary:text(v.summary??v.description,300),field:text(v.field,70),before:scalar(v.before??v.oldValue),after:scalar(v.after??v.newValue),verified:typeof v.verified==='boolean'?v.verified:null,source:source(v.source),date:text(v.updated??v.date??v.seenAt,60)})),checkedCount:rows.length,total:num(raw?.meta?.total),partial:raw?.meta?.next!=null||num(raw?.meta?.total)>rows.length,sourceUrl:'https://foreverdb.net/changes'};
}
export function normalizeFavor(raw){
 const d=raw?.data??raw??{};
 const crates=list(d.waylaidCrates??d.crates).slice(0,100).filter(v=>v&&typeof v==='object').map(v=>({id:id(v.itemId??v.item?.id??v.id),name:name(v),requiredLevel:num(v.requiredLevel??v.level),favor:num(v.favor??v.favorReward),bundles:items(v.bundles??v.reagents??v.items),source:source(v.source)})).filter(v=>v.name||v.id);
 const vendors=list(d.vendors).slice(0,30).filter(v=>v&&typeof v==='object').map(v=>({contact:contact(v.npc??v.vendor??v),items:list(v.sells??v.items).slice(0,100).map(i=>({id:id(i?.itemId??i?.item?.id??i?.id),name:name(i),favor:num(i?.favor??i?.favorCost),reputation:text(i?.reputationRank??i?.requiresReputation??i?.reputation?.rank,80),costs:costs(i?.costs)})).filter(v=>v.name||v.id)}));
 return {currency:name(d.currency)||"Merchant's Favor",crates,vendors,note:text(d.note??d.description,400),supported:crates.length>0||vendors.length>0,sourceUrl:'https://foreverdb.net/merchants-favor'};
}
export function createAtlasDetailsService(options={}){
 const get=options.get??createDetailClient(options);
 return {
  quest:async({id:questId})=>{const raw=await get(`quests/${validId(questId)}`);return {quest:normalizeQuest(raw,questId),archiveFreshness:raw.archiveFreshness??null,attributionUrl:'https://foreverdb.net'}},
  trainer:async({id:trainerId,zone,profession,offset=0})=>{
   validId(trainerId);validZone(zone);if(!SLUGS.has(profession))throw Error('Invalid profession');if(!Number.isSafeInteger(offset)||offset<0||offset>2000||offset%100)throw Error('Invalid recipe offset');
   const raw=await get(`professions/${profession}`,{limit:100,offset}),d=raw.data??raw,recipes=list(d.recipes);
   const total=num(raw.meta?.total??d.recipeCount);return {profession,archiveFreshness:raw.archiveFreshness??null,ranks:list(d.ranks).slice(0,15).map(rank),recipes:recipes.map(r=>recipeForTrainer(r,trainerId,zone)).filter(Boolean),offset,scanned:offset+recipes.length,total,nextOffset:recipes.length===100&&(total===null||offset+recipes.length<total)&&offset<2000?offset+100:null,partial:true,sourceUrl:`https://foreverdb.net/profession/${profession}`};
  },
  changes:async({kind,id:entityId})=>{validId(entityId);if(!['item','npc','vendor','trainer','quest'].includes(kind))throw Error('Invalid change kind');return normalizeChanges(await get('changes-seen',{kind,limit:100,offset:0}),kind,entityId)},
  item:async({id:itemId})=>{
   const raw=await get(`items/${validId(itemId)}`),d=raw.data??raw;if(id(d.id)!==itemId||!name(d))throw Error('Item identity mismatch');
   const dis=d.disenchant;
   return {id:itemId,name:name(d),requiredLevel:num(d.requiredLevel),itemLevel:num(d.itemLevel),binding:text(typeof d.binding==='object'?d.binding?.name:d.binding,100),sellPriceCopper:num(d.sellPrice??d.sellPriceCopper),description:text(d.description,400),stats:list(d.stats).slice(0,25).map(s=>({name:text(s?.name??s?.stat?.name),value:typeof (s?.value??s?.amount)==='number'&&Number.isFinite(s?.value??s?.amount)?s?.value??s?.amount:null})).filter(s=>s.name&&s.value!==null),disenchant:items(Array.isArray(dis)?dis:dis?.materials??dis?.results??dis?.loot),disenchantSource:source(dis?.source),source:source(d.source),sourceUrl:`https://foreverdb.net/item/${itemId}`};
  },
  favor:async()=>normalizeFavor(await get('merchants-favor'))
 };
}
export function atlasDetailsPlugin(){return {name:'everpath-atlas-details',apply:'serve',configureServer(server){if(typeof process.loadEnvFile==='function')try{process.loadEnvFile('.env')}catch{}const service=createAtlasDetailsService({env:{...process.env}});localEndpoint(server,'/__everpath/quest-detail',service.quest);localEndpoint(server,'/__everpath/trainer-details',service.trainer);localEndpoint(server,'/__everpath/world-updates',service.changes);localEndpoint(server,'/__everpath/item-details',service.item);localEndpoint(server,'/__everpath/merchants-favor',service.favor)}}}
