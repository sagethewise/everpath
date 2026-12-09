import {foreverFetch} from './forever-budget.mjs';
/** Documented ForeverDB endpoints only; no inferred POIs or invented positions. */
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
function trainerRows(value){if(Array.isArray(value))return value.flatMap(trainerRows);if(!value||typeof value!=='object')return [];if(value.name||value.npc?.name||value.trainer?.name)return [value];return Object.values(value).flatMap(v=>v&&typeof v==='object'?trainerRows(v):[])}
export function normalizeTrainers(raw,slug){
 const d=raw?.data??raw??{},root=d.profession&&typeof d.profession==='object'?d.profession:d;
 const rankRows=arr(d.ranks).length?arr(d.ranks):arr(root.ranks);
 const learned=r=>arr(r?.learnedFrom?.sources).filter(s=>/trainer|training/i.test(text(s?.type??s?.method??s?.kind))).map(s=>({...s,npc:s.npc??s.trainer??s}));
 const ranks=rankRows.flatMap(r=>[...trainerRows(r?.trainers),...learned(r)].map(t=>({...t,rank:t.rank??r.name})));
 const rows=[...trainerRows(d.trainers),...trainerRows(root.trainers),...ranks];
 const results=new Map();for(const t of rows){const npc=t.npc??t.trainer??t,location=t.location??npc.location??t.position??npc.position??t,zone=zoneName(location.zone??t.zone??npc.zone),name=text(npc.name??t.name);if(!name)continue;const npcId=id(npc.id??t.npcId),key=`${npcId??norm(name)}:${norm(zone)}`,old=results.get(key);const training=[label(slug),text(typeof t.rank==='string'?t.rank:t.rank?.name??t.skillRank)].filter(Boolean);if(old){old.training=[...new Set([...old.training,...training])];old.coordinates??=zone&&!t.instance&&!location.instance?coordinates(location):null;old.seenInForever||=t.seenInForever===true||npc.seenInForever===true;continue}results.set(key,{id:npcId,name,zone,coordinates:zone&&!t.instance&&!location.instance?coordinates(location):null,title:text(t.title??npc.title)||`${label(slug)} Trainer`,training,trainingSlugs:[slug],professionRanks:rankRows.map(rank),side:text(t.side??t.faction),source:text(t.source??npc.source)||'ForeverDB profession trainer data',seenInForever:t.seenInForever===true||npc.seenInForever===true,roles:['Profession trainer'],categories:['trainer'],isVendor:false});}
 return {records:[...results.values()],hasTrainerField:Object.hasOwn(d,'trainers')||Object.hasOwn(root,'trainers')||rankRows.some(r=>Object.hasOwn(r??{},'trainers')||Array.isArray(r?.learnedFrom?.sources))};
}
// Published Forever dungeon/raid scope, checked 2026-12-09.
 // Source: https://foreverdb.net/help/dungeons-and-raids and https://foreverdb.net/raids
const announcedRaids=new Set(['barrowdeeps','hyjalsummit','onyxiaslair']);
const foreverDungeons=new Set(['hallofthanes','ruinsoflordaeron','excavationsitewetlands','cityofdalaran','drownedcity','kroldokstronghold','alcazprison','blackmawhold','shapersterrace']);
const returningDungeons=new Set(['ragefirechasm','wailingcaverns','deadmines','shadowfangkeep','blackfathomdeeps','stockade','stormwindstockade','razorfenkraul','razorfendowns','gnomeregan','scarletmonastery','scarletmonasterygraveyard','scarletmonasterylibrary','scarletmonasteryarmory','scarletmonasterycathedral','uldaman','zulfarrak','maraudon','sunken temple','sunkentemple','templeofatalhakkar','blackrockdepths','blackrockspire','lowerblackrockspire','upperblackrockspire','diremaul','diremauleast','diremaulwest','diremaulnorth','stratholme','scholomance']);
export function instanceAvailability(row){
 const name=norm(row.name).replace(/^the/,'');
 if(announcedRaids.has(name))return 'announced';
 if(row.kind==='raid')return 'client-reference';
 if(foreverDungeons.has(name))return 'forever';
 if(returningDungeons.has(name)||name.startsWith('scarletmonastery')||name.startsWith('diremaul'))return 'returning';
 return 'client-reference';
}
export function normalizeInstance(raw){
 const d=raw?.data??raw;if(!d||!text(d.name))return null;const rawType=text(d.type??d.instanceType??d.category).toLowerCase();const normalizedName=norm(d.name).replace(/^the/,'');const kind=rawType.includes('raid')||d.isRaid===true||announcedRaids.has(normalizedName)?'raid':rawType.includes('dungeon')||rawType==='party'||foreverDungeons.has(normalizedName)||returningDungeons.has(normalizedName)?'dungeon':'unknown';
 const entrance=d.entrance??d.location?.entrance,position=entrance?.location??entrance?.position??entrance,entranceZone=zoneName(position?.zone??entrance?.zone),zone=entranceZone||zoneName(d.zone??d.location?.zone??d.entranceZone);
 const range=Array.isArray(d.levelRange)?d.levelRange:Array.isArray(d.levels)?d.levels:[],levels=d.levels&&typeof d.levels==='object'?d.levels:{};
 return {id:id(d.id),name:text(d.name),kind,zone,minLevel:num(d.minLevel??d.levelMin??levels.min??d.levelRange?.min??range[0]),maxLevel:num(d.maxLevel??d.levelMax??levels.max??d.levelRange?.max??range[1]),capacity:num(d.groupSize??d.maxPlayers??d.players??d.capacity),coordinates:entranceZone&&entranceZone===zone&&!entrance?.instance&&!position?.instance?coordinates(position):null,loot:normalizeLoot(d),bosses:arr(d.bosses).slice(0,40).map(b=>({id:id(b?.id),name:text(typeof b==='string'?b:b?.name)})).filter(b=>b.name),source:text(d.source)||'ForeverDB dungeon API',newInForever:d.newInForever===true,sourceUrl:typeof d.url==='string'&&d.url.startsWith('https://foreverdb.net/')?d.url:'https://foreverdb.net/dungeons'};
}
export function mergeInstanceReference(live,saved){
 const result=live.map(row=>{const ref=saved.find(r=>norm(r.name).replace(/^the/,'')===norm(row.name).replace(/^the/,'')&&!(r.id!=null&&row.id!=null&&r.id!==row.id));if(!ref)return row;const use=ref.coordinates&&(!row.zone||norm(row.zone)===norm(ref.zone));return {...row,zone:row.zone||ref.zone,coordinates:row.coordinates??(use?ref.coordinates:null),source:!row.coordinates&&use?`${row.source} · ${ref.source}`:row.source,sourceUrl:row.sourceUrl==='https://foreverdb.net/dungeons'?ref.sourceUrl:row.sourceUrl}});
 return [...result,...saved.filter(ref=>!result.some(r=>norm(r.name).replace(/^the/,'')===norm(ref.name).replace(/^the/,'')&&!(ref.id!=null&&r.id!=null&&ref.id!==r.id)))];
}
export function createWorldAtlasService({env=process.env,fetchImpl=foreverFetch,now=Date.now,trainerFallback=trainerReference,instanceFallback=reference}={}){
 const cache=new Map(),pending=new Map();let blockedUntil=0;
 async function get(path,params={}){if(!env.FOREVERDB_API_KEY)throw Error('FOREVERDB_API_KEY is missing');if(now()<blockedUntil)throw Error('ForeverDB request limit reached; try again later');const u=new URL('https://api.foreverdb.net/api/v1/'+path);for(const [k,v]of Object.entries(params))u.searchParams.set(k,String(v));const key=u.href,old=cache.get(key);if(old&&now()-old.at<1800000)return old.value;if(pending.has(key))return pending.get(key);const work=(async()=>{const r=await fetchImpl(u,{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json','User-Agent':'Everpath/2.7 (local companion)'},signal:AbortSignal.timeout(15000)});if(!r.ok){if(r.status===429||r.status===402)blockedUntil=now()+Math.max(60000,Math.min(300000,Number(r.headers?.get?.('Retry-After'))*1000||60000));throw Error(`ForeverDB HTTP ${r.status}`)}const value=await r.json();if(cache.size>100)cache.clear();cache.set(key,{at:now(),value});return value})();pending.set(key,work);try{return await work}finally{pending.delete(key)}}
 let trainerSnapshot=null,trainerPending=null,instanceSnapshot=null;
 async function trainers({zone='',training='all'}={}){
  if(typeof zone!=='string'||zone.length>90)throw Error('Invalid zone');if(training!=='all'&&!TRAINING_SLUGS.includes(training))throw Error('Invalid training profession');
  if(!env.FOREVERDB_API_KEY)return {zone,records:trainerFallback.records.filter(t=>(!zone||norm(t.zone)===norm(zone))&&(training==='all'||t.training.includes(label(training)))),partial:true,status:'saved-reference',checkedAt:trainerFallback.checkedAt,coverage:{loaded:0,total:12},note:'Profession trainers require your local ForeverDB key. A general class / weapon trainer endpoint is not documented; the provider directory is linked separately.'};
  if(!trainerSnapshot||now()-trainerSnapshot.at>(trainerSnapshot.partial?60000:1800000)){if(!trainerPending)trainerPending=(async()=>{const rows=[],failed=[];let next=0;await Promise.all(Array.from({length:2},async()=>{while(next<TRAINING_SLUGS.length){if(now()<blockedUntil)break;const slug=TRAINING_SLUGS[next++];try{const value=normalizeTrainers(await get(`professions/${slug}`,{limit:1}),slug);rows.push(...value.records);if(!value.hasTrainerField)failed.push(slug)}catch{failed.push(slug)}}}));const merged=new Map();for(const row of [...rows,...trainerFallback.records.filter(r=>!rows.some(v=>norm(v.name)===norm(r.name)&&norm(v.zone)===norm(r.zone)))]){const k=`${row.id??norm(row.name)}:${norm(row.zone)}`,old=merged.get(k);if(old){old.training=[...new Set([...old.training,...row.training])];old.trainingSlugs=[...new Set([...(old.trainingSlugs??[]),...(row.trainingSlugs??[])])];old.coordinates??=row.coordinates;old.seenInForever||=row.seenInForever}else merged.set(k,row)}return {at:now(),records:[...merged.values()],partial:failed.length>0||next<12,loaded:Math.max(0,next-failed.length),failed:[...failed,...TRAINING_SLUGS.slice(next)]}})().finally(()=>{trainerPending=null});trainerSnapshot=await trainerPending}
  return {zone,records:trainerSnapshot.records.filter(t=>(!zone||norm(t.zone)===norm(zone))&&(training==='all'||t.training.includes(label(training)))),partial:trainerSnapshot.partial,status:trainerSnapshot.loaded?'live':'saved-reference',coverage:{loaded:trainerSnapshot.loaded,total:12,failed:trainerSnapshot.failed},checkedAt:new Date(trainerSnapshot.at).toISOString(),note:'Profession trainers from 12 profession endpoints. General class / weapon trainers are not exposed by a dedicated documented API; use the linked provider directory.',attributionUrl:'https://foreverdb.net'};
 }
 async function instances(body={}){
  if(body.id!==undefined){if(!id(body.id))throw Error('Invalid dungeon ID');const normalized=normalizeInstance(await get(`dungeons/${body.id}`));if(!normalized||normalized.id!==body.id)throw Error('Dungeon identity mismatch');return {instance:normalized,attributionUrl:'https://foreverdb.net'}}
  if(!env.FOREVERDB_API_KEY)return {instances:instanceFallback.instances.map(v=>({...v,availability:instanceAvailability(v)})),status:'saved-reference',partial:true,checkedAt:instanceFallback.checkedAt,attributionUrl:'https://foreverdb.net',note:'Partial public-page reference. Your local ForeverDB connection loads the full available dungeon / raid index.'};
  if(instanceSnapshot&&now()-instanceSnapshot.at<1800000)return instanceSnapshot.value;
  const records=[];let complete=false;for(let page=0;page<3;page++){try{const raw=await get('dungeons',{limit:100,offset:page*100}),data=raw.data??raw;if(!Array.isArray(data)&&!Array.isArray(data?.dungeons)&&!Array.isArray(data?.instances))break;const rows=Array.isArray(data?.instances)?data.instances:arr(data,'dungeons');records.push(...rows.map(normalizeInstance).filter(Boolean));const total=Number(raw.meta?.total);if(rows.length<100||(Number.isFinite(total)&&records.length>=total)){complete=true;break}}catch(error){if(!records.length)return {instances:instanceFallback.instances.map(v=>({...v,availability:instanceAvailability(v)})),status:'saved-reference',partial:true,coverage:{loaded:0,total:instanceFallback.instances.length,mapped:instanceFallback.instances.filter(v=>v.coordinates).length},sourceDiagnostic:{providerStatus:Number(/HTTP (\d{3})/.exec(String(error.message))?.[1])||null},checkedAt:instanceFallback.checkedAt,attributionUrl:'https://foreverdb.net'};break}}
  const merged=mergeInstanceReference(records,instanceFallback.instances).map(v=>({...v,availability:instanceAvailability(v)}));const value={instances:merged,status:records.length?'live':'saved-reference',partial:!complete||!records.length,coverage:{loaded:records.length,mapped:merged.filter(v=>v.coordinates).length,total:merged.length,upstreamComplete:complete&&records.length>0},checkedAt:new Date(now()).toISOString(),attributionUrl:'https://foreverdb.net'};instanceSnapshot={at:now(),value};return value;
 }
 return {trainers,instances};
}
export function worldAtlasPlugin(){return {name:'everpath-world-atlas',apply:'serve',configureServer(server){if(typeof process.loadEnvFile==='function')try{process.loadEnvFile('.env')}catch{}const service=createWorldAtlasService({env:{...process.env}});localEndpoint(server,'/__everpath/trainers',service.trainers);localEndpoint(server,'/__everpath/instances',service.instances)}}}
