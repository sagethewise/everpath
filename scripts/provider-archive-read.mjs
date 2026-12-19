// Server-only, exact request archive. Keep the provider fetch and quota guard as the fallback.
const allowed=/^(vendors(?:\/[1-9][0-9]{0,8})?|items\/[1-9][0-9]{0,8}|professions(?:\/[a-z-]{1,40})?|gathering\/(?:herbalism|mining|skinning|fishing)|quests(?:\/[1-9][0-9]{0,8})?)$/;
export function archiveScope(input,init={}){
 try{
  const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);
  if(u.origin!=='https://foreverdb.net'||u.username||u.password||u.hash||!u.pathname.startsWith('/api/v1/')||(init.method??input?.method??'GET').toUpperCase()!=='GET')return null;
  const path=u.pathname.slice(8);if(!allowed.test(path))return null;
  const params=Object.create(null);
  for(const [k,v] of u.searchParams){
   if(!['zone','limit','offset','full'].includes(k)||Object.hasOwn(params,k)||v.length>90)return null;
   if((k==='limit'||k==='offset')&&!/^\d{1,7}$/.test(v)||k==='full'&&!['true','false'].includes(v)||k==='zone'&&!/^[\w\s'’\-]+$/.test(v))return null;
   params[k]=v;
  }
  return {path,params};
 }catch{return null}
}
export function createArchivedProviderFetch({env=process.env,liveFetch,send=fetch,now=Date.now,freshMs=86400000,maxAgeMs=604800000,workerManaged=false}={}){
 const pending=new Map(),cache=new Map();
 const ageAllowed=(age,scope)=>Number.isFinite(age)&&age>=0&&(age<=maxAgeMs||(workerManaged&&/^quests\/\d+$/.test(scope.path)&&Object.keys(scope.params).length===0));
 const usable=(saved,scope)=>ageAllowed(now()-Date.parse(saved?.fetchedAt),scope);
 const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
 async function lookup(scope){
  if(!base||!key)return null;
  const cacheKey=JSON.stringify([scope.path,Object.entries(scope.params).sort()]);
  const old=cache.get(cacheKey);if(old&&old.until>now()&&usable(old.value,scope))return old.value;
  if(old)cache.delete(cacheKey);
  if(pending.has(cacheKey))return pending.get(cacheKey);
  if(pending.size>=32)return null;
  const work=(async()=>{
   try{
    const quest=/^quests\/(\d+)$/.exec(scope.path);
    const exactQuest=quest&&Object.keys(scope.params).length===0;
    const url=new URL('/rest/v1/rpc/'+(exactQuest?'everpath_quest_archive_read':'everpath_provider_archive_read'),base);
    if(url.protocol!=='https:'||url.username||url.password)return null;
    const r=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(exactQuest?{p_id:Number(quest[1])}:{p_path:scope.path,p_params:scope.params}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(2000)});
    if(!r.ok)return null;
    const b=await r.json(),age=now()-Date.parse(b?.fetchedAt);
    if(!b||!b.data||typeof b.data!=='object'||!b.meta||typeof b.meta!=='object'||Array.isArray(b.meta)||!ageAllowed(age,scope))return null;
    const expectedId=/^(?:items|vendors|quests)\/(\d+)$/.exec(scope.path);
    if(expectedId&&Number(b.data.id)!==Number(expectedId[1]))return null;
    // Preserve source attribution and pagination; do not fabricate provider client identity.
    const body=JSON.stringify({data:b.data,meta:b.meta});
    if(Buffer.byteLength(body)>1000000)return null;
    const value={body,fetchedAt:b.fetchedAt};
    if(cache.size>=32)cache.delete(cache.keys().next().value);
    cache.set(cacheKey,{value,until:now()+60000});return value;
   }catch{return null}
  })().finally(()=>pending.delete(cacheKey));
  pending.set(cacheKey,work);return work;
 }
 const archived=(saved,stale)=>new Response(saved.body,{headers:{'Content-Type':'application/json','X-Everpath-Source':stale?'foreverdb-archive-stale':'foreverdb-archive','X-Everpath-Fetched-At':saved.fetchedAt}});
 return async(input,init={})=>{
  if(init.signal?.aborted)throw init.signal.reason;
  const scope=archiveScope(input,init);
  if(!scope||!base||!key)return liveFetch(input,init);
  const saved=await lookup(scope);
  if(init.signal?.aborted)throw init.signal.reason;
  if(usable(saved,scope)&&now()-Date.parse(saved.fetchedAt)<=freshMs)return archived(saved,false);
  // Worker-managed catalogs preserve valid archived data without on-demand refresh.
  if(workerManaged&&usable(saved,scope))return archived(saved,true);
  try{
   const response=await liveFetch(input,init);
   if(usable(saved,scope)&&[402,408,429,500,502,503,504].includes(response.status))return archived(saved,true);
   return response;
  }catch(error){
   if(init.signal?.aborted)throw error;
   if(usable(saved,scope))return archived(saved,true);
   throw error;
  }
 };
}
