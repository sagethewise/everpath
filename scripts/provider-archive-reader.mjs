/** Internal exact-request archive. No arbitrary client query or raw editorial response. */
const BASE='https://sabqnocmojsvqchufplj.supabase.co';
const supported=path=>/^(items(?:\/\d+)?|dungeons(?:\/\d+)?|professions(?:\/[a-z-]+)?|merchants-favor|zones|gathering\/(?:herbalism|mining|skinning|fishing)|poisons|disenchant|itemsets(?:\/\d+)?|vendors(?:\/\d+)?|creatures(?:\/\d+)?|endgame|battlegrounds|buffs-nerfs|meta)$/.test(path);
export function createProviderArchiveReader({env=process.env,fetchImpl=fetch,now=Date.now}={}){
 const key=env.SUPABASE_SECRET_KEY,configured=Boolean(key&&(env.NEXT_PUBLIC_SUPABASE_URL??env.SUPABASE_URL??'').replace(/\/$/,'')===BASE),cache=new Map(),pending=new Map();
 return async function read(path,params={}){
  if(!configured||!supported(path)||!params||typeof params!=='object'||Array.isArray(params))return null;
  const normalized=Object.fromEntries(Object.entries(params).sort(([a],[b])=>a.localeCompare(b)));
  if(/^dungeons\/\d+$/.test(path)&&!Object.keys(normalized).length)normalized.loot='full';
  const cacheKey=JSON.stringify([path,normalized]),old=cache.get(cacheKey);if(old&&now()-old.at<60000)return old.result;
  if(pending.has(cacheKey))return pending.get(cacheKey);
  const work=(async()=>{try{const headers={apikey:key,'Content-Type':'application/json'};if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
   const gatheringZone=path.startsWith('gathering/')&&typeof normalized.zone==='string'&&Object.keys(normalized).length===1;
   const rpc=gatheringZone?'everpath_read_gathering_archive':'everpath_read_provider_payload',body=gatheringZone?{p_path:path,p_zone:normalized.zone}:{p_path:path,p_params:normalized};
   const response=await fetchImpl(BASE+'/rest/v1/rpc/'+rpc,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(4000)});
   if(!response.ok)return null;const v=await response.json();
   if(!v?.data||!v.savedAt||v.reviewStatus!=='source-record'||['identity-unverified','schema-unverified','pagination-mismatch'].includes(v.meta?.coverageStatus))return null;
   const result={data:v.data,meta:{...v.meta?.pagination,build:v.build,attributionRequired:v.meta?.attributionRequired,sourceStatus:'saved-snapshot',savedAt:v.savedAt},savedAt:v.savedAt,dataSource:'supabase-provider-archive'};
   if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(cacheKey,{at:now(),result});return result;
  }catch{return null}})();pending.set(cacheKey,work);try{return await work}finally{pending.delete(cacheKey)}
 };
}
export function withProviderArchive(transport,{env=process.env,reader=createProviderArchiveReader({env})}={}){
 return async function(input,init){
  let u;try{u=new URL(typeof input==='string'||input instanceof URL?input:input.url)}catch{return transport(input,init)}
  if(u.origin!=='https://api.foreverdb.net'||!u.pathname.startsWith('/api/v1/')||(init?.method??input?.method??'GET').toUpperCase()!=='GET')return transport(input,init);
  const path=u.pathname.slice('/api/v1/'.length),params={};
  for(const [k,v] of u.searchParams){
   if(Object.hasOwn(params,k))return transport(input,init);
   params[k]=['limit','offset','easy','level'].includes(k)&&/^\d+$/.test(v)?Number(v):k==='full'&&v==='true'?true:v;
  }
  const saved=await reader(path,params);
  return saved?Response.json(saved,{headers:{'X-Everpath-Source':'supabase-snapshot'}}):transport(input,init);
 };
}

/** Full-catalog region lookup; null means coverage insufficient, not an empty region. */
export function createArchivedZoneReader({env=process.env,fetchImpl=fetch,now=Date.now}={}){
 const key=env.SUPABASE_SECRET_KEY,configured=Boolean(key&&(env.NEXT_PUBLIC_SUPABASE_URL??env.SUPABASE_URL??'').replace(/\/$/,'')===BASE),cache=new Map();
 return async function read(kind,zone){
  if(!configured||!['quests','vendors','creatures'].includes(kind)||typeof zone!=='string'||!zone.trim()||zone.length>90)return null;
  const cacheKey=kind+':'+zone.trim().toLowerCase(),old=cache.get(cacheKey);if(old&&now()-old.at<60000)return old.value;
  try{const headers={apikey:key,'Content-Type':'application/json'};if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
   const r=await fetchImpl(BASE+'/rest/v1/rpc/everpath_read_archived_zone',{method:'POST',headers,body:JSON.stringify({p_kind:kind,p_zone:zone.trim()}),redirect:'error',signal:AbortSignal.timeout(5000)});
   if(!r.ok)return null;const v=await r.json();if(!v||v.complete!==true||!Array.isArray(v.data)||!['supabase-quest-catalog','supabase-provider-catalog'].includes(v.source))return null;
   const value={data:{[kind]:v.data},complete:true,sourceStatus:v.source,savedAt:v.savedAt??null,build:v.build??null};if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(cacheKey,{at:now(),value});return value;
  }catch{return null}
 };
}
