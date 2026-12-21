import {createProviderArchiveReader} from './provider-archive-reader.mjs';
import {normalizeClassChanges,readArchivedClassChanges} from './class-changes.mjs';
import {foreverFetch} from './forever-budget.mjs';
const CLASSES=new Set(['druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior']);
const validClass=v=>{if(!CLASSES.has(v))throw Error('Invalid workshop class');return v};
const page=({limit=25,offset=0}={})=>{if(!Number.isInteger(limit)||limit<1||limit>100||!Number.isInteger(offset)||offset<0||offset>100000)throw Error('Invalid page');return {limit,offset}};
const query=v=>{if(typeof v!=='string'||v.length>120)throw Error('Invalid spell query');return v.trim()};
const id=v=>{if(!Number.isSafeInteger(v)||v<1||v>100000000)throw Error('Invalid spell ID');return v};
const build=v=>{if(typeof v!=='string'||!/^\d+\.\d+\.\d+\.\d+$/.test(v))throw Error('Invalid build');return v};
export function createWorkshopClassService({env=process.env,fetchImpl=foreverFetch,preferArchive=env.EVERPATH_SAVED_SPELLS==='1',archiveFetch=fetch}={}){
 const readArchive=createProviderArchiveReader({env,fetchImpl:archiveFetch});
 async function savedRecord(kind,keyValue){
  const key=env.SUPABASE_SECRET_KEY,base='https://sabqnocmojsvqchufplj.supabase.co';
  if(!preferArchive||!key||(env.NEXT_PUBLIC_SUPABASE_URL??env.SUPABASE_URL??'').replace(/\/$/,'')!==base)return null;
  try{
   const headers={apikey:key,'Content-Type':'application/json'};if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
   const res=await archiveFetch(base+'/rest/v1/rpc/everpath_read_workshop_record',{method:'POST',headers,body:JSON.stringify({p_kind:kind,p_key:String(keyValue)}),redirect:'error',signal:AbortSignal.timeout(4000)});
   if(!res.ok)return null;const raw=await res.json();
   if(!raw?.savedAt||typeof raw.build!=='string'||!raw.data||typeof raw.archiveStale!=='boolean')return null;
   if(kind==='spell')return raw.dataSource==='supabase-snapshot'&&Number(raw.data.id)===keyValue?raw:null;
   return raw.dataSource==='supabase-class-snapshot'&&String(raw.data.name).toLowerCase()===keyValue&&Array.isArray(raw.data.abilities)&&raw.data.abilities.length&&raw.data.talentTrees?.length===3?raw:null;
  }catch{return null}
 }
 async function attachAbilityIcons(raw,className){
  const key=env.SUPABASE_SECRET_KEY,base='https://sabqnocmojsvqchufplj.supabase.co';
  if(!key||!preferArchive||(env.NEXT_PUBLIC_SUPABASE_URL??env.SUPABASE_URL??'').replace(/\/$/,'')!==base||typeof raw.build!=='string')return raw;
  try{
   const headers={apikey:key,'Content-Type':'application/json'};
   if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
   const res=await archiveFetch(base+'/rest/v1/rpc/everpath_class_ability_icons',{method:'POST',headers,body:JSON.stringify({p_class:className,p_build:raw.build}),redirect:'error',signal:AbortSignal.timeout(4000)});
   if(!res.ok)return raw;
   const icons=await res.json();
   if(!icons||typeof icons!=='object'||Array.isArray(icons))return raw;
   const abilities=raw.data?.abilities;
   if(!Array.isArray(abilities))return raw;
   return {...raw,data:{...raw.data,abilities:abilities.map(a=>({...a,ranks:Array.isArray(a.ranks)?a.ranks.map(rank=>{
    const icon=icons[String(rank.spellId)];
    return typeof icon==='string'&&/^https:\/\/foreverdb\.net\/icons\/\d+\.webp$/.test(icon)?{...rank,icon}:rank;
   }):a.ranks}))}};
  }catch{return raw;}
 }
 async function get(path,params={}){
  if(!env.FOREVERDB_API_KEY)throw Error('FOREVERDB_API_KEY is missing');
  const u=new URL('https://api.foreverdb.net/api/v1/'+path);
  for(const [k,v] of Object.entries(params))if(v!==undefined&&v!=='')u.searchParams.set(k,String(v));
  const res=await fetchImpl(u.toString(),{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json'},signal:AbortSignal.timeout(15000),redirect:'error'});
  if(!res.ok)throw Error('ForeverDB HTTP '+res.status);
  const raw=await res.json();
  if(env.FOREVERDB_DEVELOPER_ID&&raw.meta?.client!==env.FOREVERDB_DEVELOPER_ID)throw Error('Source identity mismatch');
  if(!raw.data||typeof raw.data!=='object')throw Error('Invalid source response');
  // The documented endpoints return public game data. Preserve their nested schemas,
  // rather than dropping unrecognized rank, tree, media and licensing fields.
  // Do not expose the developer identity or other private metadata.
  return {data:raw.data,build:raw.meta?.build??null,attribution:'Data from ForeverDB.net',attributionUrl:'https://foreverdb.net',attributionRequired:raw.meta?.attributionRequired??null,pagination:Object.fromEntries(['total','limit','offset','nextOffset','next','hasMore'].filter(k=>raw.meta?.[k]!==undefined).map(k=>[k,raw.meta[k]]))};
 }
 return async body=>{
  const {kind='class',className='druid'}=body;
  switch(kind){
   case 'meta':return get('meta');
   case 'classes':return get('classes');
   case 'class':{const name=validClass(className),saved=await savedRecord('class',name);if(preferArchive)return saved?attachAbilityIcons(saved,name):{data:null,dataSource:'supabase-class-snapshot',build:null};if(saved&&!saved.archiveStale)return attachAbilityIcons(saved,name);let raw;try{raw=await get('classes/'+name);if(!Array.isArray(raw.data?.abilities)||!raw.data.abilities.length||raw.data?.talentTrees?.length!==3||raw.pagination?.hasMore||raw.pagination?.next||raw.pagination?.nextOffset!=null)throw Error('Incomplete class source');}catch(e){if(!saved)throw e;raw=saved;}return attachAbilityIcons(raw,name);}
   case 'spells':return get('spells',{...page(body),q:query(body.q??'')});
   case 'spell':{const spellId=id(body.id),saved=await savedRecord('spell',spellId);if(preferArchive)return saved??{data:null,dataSource:'supabase-snapshot',build:null};if(saved&&!saved.archiveStale)return saved;try{return await get('spells/'+spellId)}catch(e){if(saved)return saved;throw e}}
   case 'builds':return get('builds',page(body));
   case 'build':{const type=body.type??'ability';if(!['ability','talent','spell'].includes(type))throw Error('Invalid change type');return get('builds/'+build(body.build),{...page(body),class:validClass(className),type})}
   case 'changes':{const name=validClass(className),params={...page(body),...(body.build?{build:build(body.build)}:{})};if(preferArchive)return readArchivedClassChanges(readArchive,name,params);const raw=await get('buffs-nerfs',{...params,class:name});return {...raw,data:normalizeClassChanges(raw.data,name),total:raw.pagination?.total??null};}
   default:throw Error('Invalid workshop request');
  }
 };
}
