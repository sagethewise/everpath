/** Aggregate-only, cached operational coverage; never returns raw payloads or credentials. */
const BASE='https://sabqnocmojsvqchufplj.supabase.co';
export function createSyncProgressService({env=process.env,fetchImpl=fetch,now=Date.now}={}){
 const key=env.SUPABASE_SECRET_KEY,configured=Boolean(key&&(env.NEXT_PUBLIC_SUPABASE_URL??env.SUPABASE_URL??'').replace(/\/$/,'')===BASE);
 let cached=null,at=0,pending=null;
 return async function read(){
  if(!configured)throw Error('Source credentials missing');
  if(cached&&now()-at<20000)return cached;
  if(pending)return pending;
  pending=(async()=>{const headers={apikey:key,'Content-Type':'application/json'};if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
   const r=await fetchImpl(BASE+'/rest/v1/rpc/everpath_sync_progress',{method:'POST',headers,body:'{}',redirect:'error',signal:AbortSignal.timeout(7000)});
   if(!r.ok)throw Error('Archive progress HTTP '+r.status);
   const v=await r.json();if(v?.source!=='supabase-archive'||!Array.isArray(v.domains)||!Array.isArray(v.routes)||!Array.isArray(v.workers)||!v.manager||!v.storage||!v.budget)throw Error('Unexpected archive progress');
   const count=x=>Number.isSafeInteger(x)&&x>=0?x:0,txt=x=>typeof x==='string'?x.slice(0,100):null;
   const result={source:'supabase-archive',checkedAt:txt(v.checkedAt),build:txt(v.build),manager:{enabled:v.manager.enabled===true,state:txt(v.manager.state),lastWorker:txt(v.manager.lastWorker),lastDispatchAt:txt(v.manager.lastDispatchAt),lastCheckedAt:txt(v.manager.lastCheckedAt),dispatchCount:count(v.manager.dispatchCount)},workers:v.workers.slice(0,2).map(w=>({name:txt(w.name),state:txt(w.state),active:w.active===true,requests:count(w.requests),batches:count(w.batches)})),budget:{day:txt(v.budget.day),used:count(v.budget.used),limit:count(v.budget.limit)},storage:{bytes:count(v.storage.bytes),safetyLimit:count(v.storage.safetyLimit)},domains:v.domains.slice(0,20).map(d=>({domain:txt(d.domain),expected:d.expected===null?null:count(d.expected),catalog:count(d.catalog),detailed:count(d.detailed),unimplemented:count(d.unimplemented)})),routes:v.routes.slice(0,40).map(r=>({route:txt(r.route),owner:txt(r.owner),total:count(r.total),saved:count(r.saved),pending:count(r.pending),blocked:count(r.blocked),deferred:count(r.deferred),reused:count(r.reused)})),questDeferred:count(v.questDeferred),gatheringSaved:count(v.gatheringSaved),questIdsWithoutData:count(v.questIdsWithoutData)};
   cached=result;at=now();return result;
  })();try{return await pending}finally{pending=null}
 };
}
