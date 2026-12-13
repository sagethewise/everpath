import {withProviderArchive} from './provider-archive-reader.mjs';
import {foreverFetch} from './forever-budget.mjs';
/** Documented ForeverDB endpoints only; no inferred POIs or invented positions. */
import {scopeForeverJournal} from './dungeon-journal-scope.mjs';
import journalReference from '../src/data/dungeon-journal-reference.json' with {type:'json'};
import {createQuestPlan} from './dungeon-quests.mjs';
import {createQuestArchive} from './quest-archive.mjs';
import {createSharedGuideService} from './shared-instance-guides.mjs';
import {normalizeFullLoot} from './dungeon-loot.mjs';
import {rank,normalizeLoot} from './atlas-fields.mjs';
import {localEndpoint} from './zone-npcs.mjs';
import trainerReference from '../src/data/trainer-reference.json' with {type:'json'};
import reference from '../src/data/instance-reference.json' with {type:'json'};
const text=(v,n=180)=>typeof v==='string'?v.trim().slice(0,n):'';
const arr=(v,key)=>Array.isArray(v)?v:Array.isArray(v?.[key])?v[key]:[];
const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
const id=v=>Number.isSafeInteger(v)&&v>0?v:null;
const norm=v=>text(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const zoneName=v=>text(typeof v==='string'?v:v?.name??v?.n??v?.zoneName);
const coordinates=v=>num(v?.x)!==null&&num(v?.y)!==null&&v.x<=100&&v.y<=100?{x:v.x,y:v.y}:null;
export const TRAINING_SLUGS=['alchemy','blacksmithing','enchanting','engineering','leatherworking','tailoring','herbalism','mining','skinning','cooking','first-aid','fishing'];
const label=slug=>slug.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');
function trainerRows(value){if(Array.isArray(value))return value.flatMap(trainerRows);if(!value||typeof value!=='object')return [];if(value.name||value.npc?.name)return [value];return Object.values(value).flatMap(v=>Array.isArray(v)?trainerRows(v):[])}
export function normalizeTrainers(raw,slug){
 const d=raw?.data??raw??{},root=d.profession&&typeof d.profession==='object'?d.profession:d;
 const rankRows=arr(d.ranks).length?arr(d.ranks):arr(root.ranks);
 const ranks=rankRows.flatMap(r=>trainerRows(r?.trainers).map(t=>({...t,rank:t.rank??r.name})));
 const rows=[...trainerRows(d.trainers),...trainerRows(root.trainers),...ranks];
 const results=new Map();for(const t of rows){const npc=t.npc??t,location=t.location??npc.location??t.position??t,zone=zoneName(location.zone??t.zone??npc.zone),name=text(npc.name??t.name);if(!name)continue;const npcId=id(npc.id??t.npcId),key=`${npcId??norm(name)}:${norm(zone)}`,old=results.get(key);const training=[label(slug),text(typeof t.rank==='string'?t.rank:t.rank?.name??t.skillRank)].filter(Boolean);if(old){old.training=[...new Set([...old.training,...training])];old.coordinates??=zone&&!t.instance&&!location.instance?coordinates(location):null;old.seenInForever||=t.seenInForever===true||npc.seenInForever===true;continue}results.set(key,{id:npcId,name,zone,coordinates:zone&&!t.instance&&!location.instance?coordinates(location):null,title:text(t.title??npc.title)||`${label(slug)} Trainer`,training,trainingSlugs:[slug],professionRanks:rankRows.map(rank),side:text(t.side??t.faction),source:text(t.source??npc.source)||'ForeverDB profession trainer data',seenInForever:t.seenInForever===true||npc.seenInForever===true,roles:['Profession trainer'],categories:['trainer'],isVendor:false});}
 return {records:[...results.values()],hasTrainerField:Object.hasOwn(d,'trainers')||Object.hasOwn(root,'trainers')||rankRows.some(r=>Object.hasOwn(r??{},'trainers'))};
}
export function normalizeInstance(raw){
 const d=raw?.data??raw;if(!d||!text(d.name))return null;const rawType=text(d.type??d.instanceType??d.category).toLowerCase();const kind=rawType.includes('raid')||d.isRaid===true?'raid':rawType.includes('dungeon')||rawType==='party'?'dungeon':'unknown';
 const entrance=d.entrance??d.location?.entrance,zone=zoneName(entrance?.zone??d.zone??d.location?.zone??d.entranceZone);
 const range=Array.isArray(d.levelRange)?d.levelRange:Array.isArray(d.levels)?d.levels:[],levels=d.levels&&typeof d.levels==='object'?d.levels:{};
 return {id:id(d.id),name:text(d.name),kind,zone,minLevel:num(d.minLevel??d.levelMin??levels.min??d.levelRange?.min??range[0]),maxLevel:num(d.maxLevel??d.levelMax??levels.max??d.levelRange?.max??range[1]),capacity:num(d.groupSize??d.maxPlayers??d.players??d.capacity),coordinates:entrance&&zoneName(entrance.zone)===zone?coordinates(entrance):null,loot:normalizeLoot(d),bosses:arr(d.bosses).slice(0,40).map(b=>({id:id(b?.id),name:text(typeof b==='string'?b:b?.name)})).filter(b=>b.name),source:text(d.source)||'ForeverDB dungeon API',newInForever:d.newInForever===true,sourceUrl:typeof d.url==='string'&&d.url.startsWith('https://foreverdb.net/')?d.url:'https://foreverdb.net/dungeons'};
}
export function createWorldAtlasService({env=process.env,fetchImpl=foreverFetch,now=Date.now}={}){fetchImpl=withProviderArchive(fetchImpl,{env});
 const readGuide=createSharedGuideService({env,fetchImpl});
 const archive=createQuestArchive({env});
 const cache=new Map(),pending=new Map();let blockedUntil=0;
 async function get(path,params={}){if(!env.FOREVERDB_API_KEY)throw Error('FOREVERDB_API_KEY is missing');if(now()<blockedUntil)throw Error('ForeverDB request limit reached; try again later');const u=new URL('https://api.foreverdb.net/api/v1/'+path);for(const [k,v]of Object.entries(params))u.searchParams.set(k,String(v));const key=u.href,old=cache.get(key);if(old&&now()-old.at<60000)return old.value;if(pending.has(key))return pending.get(key);const work=(async()=>{const r=await fetchImpl(u,{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json','User-Agent':'Everpath/2.7 (local companion)'},signal:AbortSignal.timeout(15000)});if(!r.ok){if(r.status===429||r.status===402)blockedUntil=now()+Math.max(60000,Math.min(300000,Number(r.headers?.get?.('Retry-After'))*1000||60000));const body=await r.json().catch(()=>null);const rawCode=body?.error?.code??body?.code??body?.error;const code=typeof rawCode==='string'&&['website_unverified','key_revoked','no_key','bad_key','subscription_required','rate_limit','daily_limit','not_ready'].includes(rawCode)?rawCode:'';throw Error(`ForeverDB HTTP ${r.status}${code?' '+code:''}`)}const value=await r.json();if(cache.size>100)cache.clear();cache.set(key,{at:now(),value});return value})();pending.set(key,work);try{return await work}finally{pending.delete(key)}}
 let trainerSnapshot=null,trainerPending=null,instanceSnapshot=null;
 async function trainers({zone='',training='all'}={}){
  if(typeof zone!=='string'||zone.length>90)throw Error('Invalid zone');if(training!=='all'&&!TRAINING_SLUGS.includes(training))throw Error('Invalid training profession');
  if(!env.FOREVERDB_API_KEY)return {zone,records:trainerReference.records.filter(t=>(!zone||norm(t.zone)===norm(zone))&&(training==='all'||t.training.includes(label(training)))),partial:true,status:'saved-reference',checkedAt:trainerReference.checkedAt,coverage:{loaded:0,total:12},note:'Profession trainers require your local ForeverDB key. A general class / weapon trainer endpoint is not documented; the provider directory is linked separately.'};
  if(!trainerSnapshot||now()-trainerSnapshot.at>(trainerSnapshot.partial?60000:1800000)){if(!trainerPending)trainerPending=(async()=>{const rows=[],failed=[];let next=0;await Promise.all(Array.from({length:2},async()=>{while(next<TRAINING_SLUGS.length){if(now()<blockedUntil)break;const slug=TRAINING_SLUGS[next++];try{const value=normalizeTrainers(await get(`professions/${slug}`,{limit:1}),slug);rows.push(...value.records);if(!value.hasTrainerField)failed.push(slug)}catch{failed.push(slug)}}}));const merged=new Map();for(const row of rows){const k=`${row.id??norm(row.name)}:${norm(row.zone)}`,old=merged.get(k);if(old){old.training=[...new Set([...old.training,...row.training])];old.trainingSlugs=[...new Set([...(old.trainingSlugs??[]),...(row.trainingSlugs??[])])];old.coordinates??=row.coordinates;old.seenInForever||=row.seenInForever}else merged.set(k,row)}return {at:now(),records:[...merged.values()],partial:failed.length>0||next<12,loaded:Math.max(0,next-failed.length)}})().finally(()=>{trainerPending=null});trainerSnapshot=await trainerPending}
  return {zone,records:trainerSnapshot.records.filter(t=>(!zone||norm(t.zone)===norm(zone))&&(training==='all'||t.training.includes(label(training)))),partial:trainerSnapshot.partial,status:'live',coverage:{loaded:trainerSnapshot.loaded,total:12},checkedAt:new Date(trainerSnapshot.at).toISOString(),note:'Profession trainers from 12 profession endpoints. General class / weapon trainers are not exposed by a dedicated documented API; use the linked provider directory.',attributionUrl:'https://foreverdb.net'};
 }
 async function instances(body={}){
  if(body.questPlan===true){if(typeof body.name!=='string'||body.name.length>100)throw Error('Invalid dungeon name');const catalog=await instances({journalCatalog:true});const entry=catalog.instances.find(i=>norm(i.name)===norm(body.name)&&(body.id==null||i.id===body.id));if(!entry)throw Error('Invalid dungeon selection');const shared=await readGuide({name:entry.name});const questGet=async(path,params)=>{const m=/^quests\/(\d+)$/.exec(path);if(m){const saved=await archive.readQuest(Number(m[1]));if(saved)return {data:saved.quest}}return get(path,params)};return createQuestPlan({get:questGet,dungeon:entry.name,dungeonId:entry.id,editorial:shared.guides.flatMap(g=>Array.isArray(g.payload.quests)?g.payload.quests:[]),guideStatus:shared.status})}

  if(body.journalCatalog===true&&body.id===undefined){
   const fallback=reason=>({instances:journalReference.instances,status:'saved-reference',partial:true,checkedAt:journalReference.checkedAt,attributionUrl:'https://foreverdb.net',reason});
   if(!env.FOREVERDB_API_KEY)return fallback('missing-key');
   try{const live=await instances({});const scoped=scopeForeverJournal(live.instances,journalReference.instances);return {...live,instances:scoped.instances,referenceCount:scoped.referenceCount,partial:live.partial||scoped.referenceCount>0,status:scoped.referenceCount?'mixed':live.status,reason:scoped.referenceCount?'partial-provider':undefined}}catch(error){const message=String(error);const reason=/website_unverified/.test(message)?'website-unverified':/key_revoked|bad_key|no_key/.test(message)?'key-rejected':/402|429|limit/i.test(message)?'quota':/HTTP 403/.test(message)?'provider-forbidden':'provider-unavailable';console.warn('Dungeon catalog provider unavailable',{reason});return fallback(reason)}
  }
  if(body.id!==undefined){if(!id(body.id))throw Error('Invalid dungeon ID');const full=body.loot==='full';if(body.loot!==undefined&&!full)throw Error('Invalid loot mode');const raw=await get(`dungeons/${body.id}`,full?{loot:'full'}:{});const normalized=normalizeInstance(raw);if(!normalized||normalized.id!==body.id)throw Error('Dungeon identity mismatch');return {instance:normalized,...(full?{journal:normalizeFullLoot(raw)}:{}),attributionUrl:'https://foreverdb.net'}}
  if(!env.FOREVERDB_API_KEY)return {instances:reference.instances,status:'saved-reference',partial:true,checkedAt:reference.checkedAt,attributionUrl:'https://foreverdb.net',note:'Partial public-page reference. Your local ForeverDB connection loads the full available dungeon / raid index.'};
  if(instanceSnapshot&&now()-instanceSnapshot.at<60000)return instanceSnapshot.value;
  const records=[];let complete=false;for(let page=0;page<3;page++){try{const raw=await get('dungeons',{limit:100,offset:page*100}),data=raw.data??raw;if(!Array.isArray(data)&&!Array.isArray(data?.dungeons)&&!Array.isArray(data?.instances))break;const rows=Array.isArray(data?.instances)?data.instances:arr(data,'dungeons');records.push(...rows.map(normalizeInstance).filter(Boolean));const total=Number(raw.meta?.total);if(rows.length<100||(Number.isFinite(total)&&records.length>=total)){complete=true;break}}catch(error){if(!records.length)throw error;break}}
  if(!records.length)throw Error('ForeverDB dungeon index unavailable or empty');
  const value={instances:[...new Map(records.map(v=>[v.id??norm(v.name),v])).values()],status:'live',partial:!complete,checkedAt:new Date(now()).toISOString(),attributionUrl:'https://foreverdb.net'};instanceSnapshot={at:now(),value};return value;
 }
 return {trainers,instances};
}
export function worldAtlasPlugin(){return {name:'everpath-world-atlas',apply:'serve',configureServer(server){if(typeof process.loadEnvFile==='function')try{process.loadEnvFile('.env')}catch{}const service=createWorldAtlasService({env:{...process.env}});localEndpoint(server,'/__everpath/trainers',service.trainers);localEndpoint(server,'/__everpath/instances',service.instances)}}}
