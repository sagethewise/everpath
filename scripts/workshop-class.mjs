import {foreverFetch} from './forever-budget.mjs';
const CLASSES=new Set(['druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior']);
const validClass=v=>{if(!CLASSES.has(v))throw Error('Invalid workshop class');return v};
const page=({limit=25,offset=0}={})=>{if(!Number.isInteger(limit)||limit<1||limit>100||!Number.isInteger(offset)||offset<0||offset>100000)throw Error('Invalid page');return {limit,offset}};
const query=v=>{if(typeof v!=='string'||v.length>120)throw Error('Invalid spell query');return v.trim()};
const id=v=>{if(!Number.isSafeInteger(v)||v<1||v>100000000)throw Error('Invalid spell ID');return v};
const build=v=>{if(typeof v!=='string'||!/^\d+\.\d+\.\d+\.\d+$/.test(v))throw Error('Invalid build');return v};
export function createWorkshopClassService({env=process.env,fetchImpl=foreverFetch}={}){
 async function savedSpell(spellId){
  // The importer must always read the upstream source; opt in only in deployed server routes.
  const key=env.SUPABASE_SECRET_KEY;
  if(!key||env.EVERPATH_SAVED_SPELLS!=='1')return null;
  const base='https://sabqnocmojsvqchufplj.supabase.co';
  if((env.NEXT_PUBLIC_SUPABASE_URL||'').replace(/\/$/,'')!==base)return null;
  try{
   const headers={apikey:key,'Content-Type':'application/json'};
   if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
   const res=await fetch(base+'/rest/v1/rpc/everpath_read_spell',{method:'POST',headers,body:JSON.stringify({p_id:spellId}),redirect:'error',signal:AbortSignal.timeout(4000)});
   if(!res.ok)return null;
   const raw=await res.json();
   if(!raw||Number(raw.data?.id)!==spellId||!raw.savedAt)return null;
   const age=Date.now()-Date.parse(raw.savedAt);
   if(!Number.isFinite(age)||age<0||age>24*60*60*1000)return null;
   return raw;
  }catch{return null;}
 }
 async function savedClass(className){
  const key=env.SUPABASE_SECRET_KEY,base='https://sabqnocmojsvqchufplj.supabase.co';
  if(!key||env.EVERPATH_SAVED_SPELLS!=='1'||(env.NEXT_PUBLIC_SUPABASE_URL||'').replace(/\/$/,'')!==base)return null;
  try{
   const headers={apikey:key,'Content-Type':'application/json'};
   if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
   const res=await fetch(base+'/rest/v1/rpc/everpath_read_class',{method:'POST',headers,body:JSON.stringify({p_class:className}),redirect:'error',signal:AbortSignal.timeout(4000)});
   if(!res.ok)return null;
   const raw=await res.json();
   return raw?.dataSource==='supabase-class-snapshot'&&Array.isArray(raw.data?.abilities)&&raw.data.abilities.length&&raw.data?.talentTrees?.length===3&&raw.savedAt?raw:null;
  }catch{return null;}
 }
 async function attachAbilityIcons(raw,className){
  const key=env.SUPABASE_SECRET_KEY,base='https://sabqnocmojsvqchufplj.supabase.co';
  if(!key||env.EVERPATH_SAVED_SPELLS!=='1'||(env.NEXT_PUBLIC_SUPABASE_URL||'').replace(/\/$/,'')!==base||typeof raw.build!=='string')return raw;
  try{
   const headers={apikey:key,'Content-Type':'application/json'};
   if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
   const res=await fetch(base+'/rest/v1/rpc/everpath_class_ability_icons',{method:'POST',headers,body:JSON.stringify({p_class:className,p_build:raw.build}),redirect:'error',signal:AbortSignal.timeout(4000)});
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
   case 'class':{const name=validClass(className);let raw;try{raw=await get('classes/'+name);if(!Array.isArray(raw.data?.abilities)||!raw.data.abilities.length||raw.data?.talentTrees?.length!==3||raw.pagination?.hasMore||raw.pagination?.next||raw.pagination?.nextOffset!=null)throw Error('Incomplete class source');}catch(e){raw=await savedClass(name);if(!raw)throw e;}return attachAbilityIcons(raw,name);}
   case 'spells':return get('spells',{...page(body),q:query(body.q??'')});
   case 'spell':{const spellId=id(body.id);return (await savedSpell(spellId))??get('spells/'+spellId);}
   case 'builds':return get('builds',page(body));
   case 'build':{const type=body.type??'ability';if(!['ability','talent','spell'].includes(type))throw Error('Invalid change type');return get('builds/'+build(body.build),{...page(body),class:validClass(className),type})}
   case 'changes':return get('buffs-nerfs',{...page(body),class:validClass(className),...(body.build?{build:build(body.build)}:{})});
   default:throw Error('Invalid workshop request');
  }
 };
}
