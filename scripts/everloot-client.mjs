// Independent read-only adapter; no provider code or game assets copied.
const BASE='https://everloot.app';
const TOOLS=new Set(['get_by_name','npc_page','object_page','item_page','entity_relations','world_map_near','search_knowledge']);
export function createEverlootClient({fetchImpl=globalThis.fetch,now=Date.now,maxPerHour=120}={}){
 if(!Number.isSafeInteger(maxPerHour)||maxPerHour<1||maxPerHour>200)throw Error('Invalid hourly budget');
 const calls=[],cache=new Map(),pending=new Map();let blockedUntil=0;
 return async function lookup(tool,args={}){
  if(!TOOLS.has(tool))throw Error('Unsupported Everloot tool');
  const query=new URLSearchParams();
  for(const [k,v] of Object.entries(args).sort(([a],[b])=>a.localeCompare(b))){
   if(!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(k)||!['string','number','boolean'].includes(typeof v)||String(v).length>200)throw Error('Invalid tool argument');
   query.set(k,String(v));
  }
  const url=BASE+'/api/tools/'+tool+'?'+query;
  const prior=cache.get(url);if(prior&&now()-prior.at<600000)return prior.value;
  if(pending.has(url))return pending.get(url);
  while(calls.length&&calls[0]<=now()-3600000)calls.shift();
  if(now()<blockedUntil||calls.length>=maxPerHour)throw Error('Everloot request budget exhausted');
  calls.push(now());
  const request=(async()=>{
   const r=await fetchImpl(url,{headers:{Accept:'application/json','User-Agent':'Everpath/2.12'},redirect:'error',signal:AbortSignal.timeout(15000)});
   if(r.status===429){const retry=r.headers.get('retry-after');const seconds=Number(retry);const date=Date.parse(retry??'');blockedUntil=now()+Math.max(60000,retry&&Number.isFinite(seconds)?seconds*1000:Number.isFinite(date)?date-now():3600000);throw Error('Everloot rate limited');}
   if(!r.ok)throw Error('Everloot HTTP '+r.status);
   const body=await r.json();
   if(body?.tool!==tool||!body.answer||typeof body.answer!=='object'||Array.isArray(body.answer))throw Error('Unexpected Everloot response');
   const value={provider:'Everloot',sourceUrl:url,licence:r.headers.get('x-everloot-licence'),credit:r.headers.get('x-everloot-credit'),retrievedAt:new Date(now()).toISOString(),answer:body.answer,schema:body.schema??null,publicationStatus:'review-required'};
   if(cache.size>=256)cache.delete(cache.keys().next().value);
   cache.set(url,{at:now(),value});return value;
  })();
  pending.set(url,request);
  try{return await request}finally{pending.delete(url)}
 };
}
