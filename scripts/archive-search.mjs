/** Read-only, bounded search; uses no ForeverDB requests or external search provider. */
const BASE='https://sabqnocmojsvqchufplj.supabase.co';
export function createArchiveSearch({env=process.env,fetchImpl=fetch,now=Date.now}={}){
 const key=env.SUPABASE_SECRET_KEY,configured=Boolean(key&&(env.NEXT_PUBLIC_SUPABASE_URL??env.SUPABASE_URL??'').replace(/\/$/,'')===BASE),cache=new Map(),pending=new Map();
 return async function search(body){
  const q=typeof body?.query==='string'?body.query.trim():'';
  if(q.length<2||q.length>80)throw Error('Invalid search query');
  if(!configured)return {results:[],status:'unavailable'};
  const k=q.toLowerCase(),old=cache.get(k);if(old&&now()-old.at<30000)return old.value;if(pending.has(k))return pending.get(k);
  if(pending.size>=12)return {results:[],status:'unavailable'};
  const task=(async()=>{try{
   const headers={apikey:key,'Content-Type':'application/json'};if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
   const r=await fetchImpl(BASE+'/rest/v1/rpc/everpath_search_archive',{method:'POST',headers,body:JSON.stringify({p_query:q,p_limit:24}),redirect:'error',signal:AbortSignal.timeout(4000)});
   if(!r.ok)return {results:[],status:'unavailable'};const raw=await r.json();
   if(raw?.source!=='supabase-archive'||!Array.isArray(raw.results))return {results:[],status:'unavailable'};
   const results=raw.results.slice(0,24).filter(v=>v&&typeof v.name==='string'&&v.name.length>0&&v.name.length<=250&&typeof v.id==='string'&&(['quest','spell','item'].includes(v.kind)?/^[1-9]\d{0,8}$/.test(v.id):['raid','dungeon'].includes(v.kind)&&/^[a-z0-9-]{1,100}$/.test(v.id))).map(v=>({kind:v.kind,id:v.id,name:v.name,context:typeof v.context==='string'?v.context.slice(0,100):'',detailed:v.detailed===true,coverage:['detailed','indexed','guide','not_implemented'].includes(v.coverage)?v.coverage:'indexed'}));
   const value={results,status:'available',source:'supabase-archive'};if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(k,{at:now(),value});return value;
  }catch{return {results:[],status:'unavailable'}}})();pending.set(k,task);try{return await task}finally{pending.delete(k)}
 };
}
