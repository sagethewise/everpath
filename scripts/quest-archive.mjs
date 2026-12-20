/** Trusted quest import/read adapter. Provider credentials and unreviewed raw records stay server-side. */
import {foreverFetch} from './forever-budget.mjs';
import {normalizeQuest,id,name,zoneName,questSide,num,list,text} from './atlas-fields.mjs';
const DB='https://sabqnocmojsvqchufplj.supabase.co';
export function createQuestArchive({env=process.env,fetchImpl=fetch}={}){
 const configured=Boolean(env.SUPABASE_SECRET_KEY&&(env.NEXT_PUBLIC_SUPABASE_URL??env.SUPABASE_URL??'').replace(/\/$/,'')===DB);
 async function rpc(fn,body={}){
  if(!configured)throw Error('Quest archive is not configured');
  const key=env.SUPABASE_SECRET_KEY,headers={apikey:key,'Content-Type':'application/json',Accept:'application/json'};
  if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
  const res=await fetchImpl(DB+'/rest/v1/rpc/'+fn,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error('Quest archive HTTP '+res.status);
  const raw=await res.text();return raw.trim()?JSON.parse(raw):null;
 }
 const readQuest=async questId=>{if(!configured||!id(questId))return null;try{const r=await rpc('everpath_read_quest',{p_id:questId});return r?.quest?.id===questId&&r.savedAt?{quest:r.quest,savedAt:r.savedAt,build:r.build,sourceStatus:{foreverdb:'saved-snapshot',supabase:'available'}}:null}catch{return null}};
 // The canonical chain is enriched independently of raw quest detail imports.
 async function readCanonicalQuest(questId){
  if(!configured||!id(questId))return null;
  try{
   const r=await rpc('everpath_quest_catalogue_detail',{p_id:questId}),q=r?.quest;
   if(r?.source!=='supabase-archive'||q?.id!==questId||!name(q)||!['indexed','detailed'].includes(q.status)||!Array.isArray(q.chain?.previous)||!Array.isArray(q.chain?.next))return null;
   const links=rows=>rows.flatMap(v=>id(v?.id)&&v.id!==questId&&typeof v.relation==='string'&&v.relation.trim()?[{id:v.id,name:name(v)||'Quest #'+v.id,relation:v.relation,source:typeof v.source==='string'?v.source:''}]:[]);
   const full=q.status==='detailed'?await readQuest(questId):null;
   const saved=full?.quest?.name===q.name?full:null;
   return {...saved,quest:{starts:[],ends:[],objectives:[],rewards:[],requiredFactions:[],description:"",knownInForever:null,source:"Supabase quest catalogue",...(saved?.quest??{}),...q,side:typeof q.side==="string"?q.side:"",zone:typeof q.zone==="string"?q.zone:"",chain:{...saved?.quest?.chain,previous:links(q.chain.previous),next:links(q.chain.next)},detailAvailable:Boolean(saved),sourceUrl:'https://foreverdb.net/quest/'+questId},sourceStatus:{foreverdb:'saved-snapshot',supabase:'available'},dataSource:'supabase-archive'};
  }catch{return null}
 }
 async function readInstanceQuests(slug){
  if(!configured||typeof slug!=='string'||!/^[a-z0-9-]{1,80}$/.test(slug))return null;
  try{const r=await rpc('everpath_instance_quests',{p_slug:slug});if(r?.source!=='supabase-archive'||r.slug!==slug||!Array.isArray(r.rows)||r.rows.some(q=>!id(q?.id)||!name(q)||!['indexed','detailed'].includes(q.status)))return null;return r.rows}catch{return null}
 }
 return {configured,rpc,readQuest,readCanonicalQuest,readInstanceQuests,async readZone(zone){if(!configured||!zone)return [];try{const r=await rpc('everpath_read_zone_quests',{p_zone:zone,p_limit:1000});return Array.isArray(r)?r.filter(q=>id(q.id)&&name(q)):[]}catch{return []}}};
}
export function createQuestSource({env=process.env,fetchImpl=foreverFetch}={}){
 async function get(path,params={}){
  if(!env.FOREVERDB_API_KEY)throw Error('FOREVERDB_API_KEY is missing');
  const u=new URL('https://api.foreverdb.net/api/v1/'+path);for(const [k,v] of Object.entries(params))u.searchParams.set(k,String(v));
  const r=await fetchImpl(u,{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!r.ok){const e=Error('ForeverDB HTTP '+r.status);e.http=r.status;throw e}
  const j=await r.json();if(!j.data||typeof j.data!=='object')throw Error('Invalid provider data');
  if(env.FOREVERDB_DEVELOPER_ID&&j.meta?.client!==env.FOREVERDB_DEVELOPER_ID)throw Error('Provider identity mismatch');
  const meta={provider:'ForeverDB',attribution:'Data from ForeverDB.net',attributionUrl:'https://foreverdb.net',attributionRequired:typeof j.meta?.attributionRequired==='boolean'?j.meta.attributionRequired:null,licenseNotice:'Provider GPL-3.0 data; preserve record-specific sources and licences; review redistribution separately.',build:typeof j.meta?.build==='string'?j.meta.build:null,fetchedAt:new Date().toISOString()};
  return {data:j.data,meta,pagination:{total:num(j.meta?.total),offset:num(j.meta?.offset),limit:num(j.meta?.limit),nextOffset:num(j.meta?.nextOffset),hasMore:typeof j.meta?.hasMore==='boolean'?j.meta.hasMore:null}};
 }
 return {
  async page(offset=0){if(!Number.isSafeInteger(offset)||offset<0||offset%100||offset>100000)throw Error('Invalid quest catalog offset');const r=await get('quests',{limit:100,offset});const raw=Array.isArray(r.data)?r.data:r.data.quests;if(!Array.isArray(raw)||raw.length>100)throw Error('Invalid quest page');if(r.pagination.offset!==null&&r.pagination.offset!==offset)throw Error('Provider pagination offset mismatch');const rows=raw.map(q=>({id:id(q.id??q.questId),name:name(q),zone:zoneName(q.zone),side:questSide(q.side??q.faction),level:num(q.level),requiredLevel:num(q.requiredLevel),payload:q}));if(rows.some(q=>!q.id||!q.name)||new Set(rows.map(q=>q.id)).size!==rows.length)throw Error('Invalid/duplicate quest identities in page');return {offset,total:r.pagination.total,rows,meta:r.meta,terminal:raw.length<100||(r.pagination.total!==null&&offset+raw.length>=r.pagination.total)||r.pagination.hasMore===false}},
  async detail(questId){if(!id(questId))throw Error('Invalid quest ID');const r=await get('quests/'+questId),q=normalizeQuest(r.data,questId);return {id:questId,detail:q,raw:r.data,meta:r.meta}}
 };
}
