import { normalizeQuest,id,name,zoneName,questSide,num } from "./atlas-fields.mjs";
const base="https://sabqnocmojsvqchufplj.supabase.co";
const reply=(v:unknown,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store"}});
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
class Stop extends Error{constructor(public status:string,public wait:number,message:string){super(message)}}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return reply({error:"method"},405);
 const token=req.headers.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
 if(!token)return reply({error:"unauthorized"},401);
 const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!key)return reply({error:"not-configured"},503);
 const headers={apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"};
 async function rpc(fn:string,body:Record<string,unknown>={}){
  const r=await fetch(base+"/rest/v1/rpc/"+fn,{method:"POST",headers,body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error("Archive RPC "+fn+" HTTP "+r.status);
  const t=await r.text();return t.trim()?JSON.parse(t):null;
 }
 let claim;
 try{claim=await rpc("everpath_quest_job_claim",{p_token:token})}catch{return reply({error:"claim-unavailable"},503)}
 if(!claim||typeof claim.providerKey!=="string")return reply({error:"invalid-lease"},401);
 const started=Date.now();let last=0,requests=0,indexed=0,detailed=0,deferred=0,consecutive=0,phase=claim.catalogComplete?"details":"catalog";
 let status="running",wait=0,error:string|null=null;
 const utcReset=()=>Math.max(60,Math.ceil((Date.parse(new Date().toISOString().slice(0,10)+"T00:00:00Z")+86400000-Date.now())/1000));
 function retrySeconds(r:Response){const h=r.headers.get("Retry-After");if(!h)return 120;const n=Number(h);return Math.max(60,Math.min(86400,Number.isFinite(n)?n:Math.ceil((Date.parse(h)-Date.now())/1000)||120))}
 async function get(path:string,params:Record<string,number>={}){
  if(requests>=24||Date.now()-started>85000)throw new Stop("running",0,"Batch boundary");
  await sleep(Math.max(0,3000-(Date.now()-last)));
  if(Date.now()-started>70000)throw new Stop("running",0,"Batch boundary");
  if(!await rpc("everpath_quest_job_reserve",{p_token:token}))throw new Stop("quota-wait",utcReset(),"Daily safety budget or lease exhausted");
  requests++;last=Date.now();
  const u=new URL("https://api.foreverdb.net/api/v1/"+path);
  for(const [k,v] of Object.entries(params))u.searchParams.set(k,String(v));
  const r=await fetch(u,{headers:{"X-API-Key":claim.providerKey,Accept:"application/json","User-Agent":"Everpath/2.12 (+https://everpath.zindangunlukleri.com)"},redirect:"error",signal:AbortSignal.timeout(25000)});
  if(r.status===402)throw new Stop("quota-wait",utcReset(),"Provider daily quota");
  if(r.status===429)throw new Stop("quota-wait",retrySeconds(r),"Provider rate limit");
  if([401,403].includes(r.status))throw new Stop("failed",0,"Provider access HTTP "+r.status);
  if(!r.ok){const e=new Error("Provider HTTP "+r.status) as Error&{http:number};e.http=r.status;throw e}
  const raw=await r.json();if(!raw.data||typeof raw.data!=="object")throw Error("Invalid provider data");
  const meta={provider:"ForeverDB",attribution:"Data from ForeverDB.net",attributionUrl:"https://foreverdb.net",attributionRequired:raw.meta?.attributionRequired??null,licenseNotice:"Preserve record-specific sources and licences; review redistribution separately.",build:typeof raw.meta?.build==="string"?raw.meta.build:null,fetchedAt:new Date().toISOString()};
  return {data:raw.data,meta,total:num(raw.meta?.total),offset:num(raw.meta?.offset),hasMore:raw.meta?.hasMore};
 }
 try{
  if(!claim.catalogComplete){
   const scan=await rpc("everpath_quest_job_scan",{p_token:token}),pages=scan.progress.pages??[];
   const existing=new Set(pages.map((p:any)=>p.offset));let offset=0;while(existing.has(offset))offset+=100;
   const first=pages.find((p:any)=>p.offset===0),terminal=pages.find((p:any)=>p.count<100||(p.total!==null&&p.offset+p.count>=p.total));
   if(terminal&&offset>terminal.offset){
    if(!await rpc("everpath_quest_job_mark_catalog",{p_token:token,p_total:terminal.total??terminal.offset+terminal.count}))throw new Stop("failed",0,"Catalog distinct-count mismatch");
    phase="details";
   }else while(requests<24){
    const p=await get("quests",{limit:100,offset});
    const raw=Array.isArray(p.data)?p.data:p.data.quests;
    if(!Array.isArray(raw)||raw.length>100||p.offset!==null&&p.offset!==offset)throw new Stop("failed",0,"Invalid catalog pagination");
    if(first&&(first.build&&p.meta.build&&first.build!==p.meta.build||first.total!==null&&p.total!==null&&first.total!==p.total))throw new Stop("failed",0,"Provider catalog changed mid-scan; restart scan safely");
    const rows=raw.map((q:any)=>({id:id(q.id??q.questId),name:name(q),zone:zoneName(q.zone),side:questSide(q.side??q.faction),level:num(q.level),requiredLevel:num(q.requiredLevel),payload:q}));
    if(rows.some((q:any)=>!q.id||!q.name)||new Set(rows.map((q:any)=>q.id)).size!==rows.length)throw new Stop("failed",0,"Invalid or duplicate quest IDs");
    const n=await rpc("everpath_stage_quest_catalog",{p_offset:offset,p_total:p.total,p_build:p.meta.build,p_rows:rows,p_meta:p.meta});if(n!==rows.length)throw new Stop("failed",0,"Catalog row count mismatch");indexed+=n;
    if(raw.length<100||p.total!==null&&offset+raw.length>=p.total||p.hasMore===false){
     if(!await rpc("everpath_quest_job_mark_catalog",{p_token:token,p_total:p.total??offset+raw.length}))throw new Stop("failed",0,"Catalog distinct-count mismatch");
     phase="details";break;
    }
    offset+=100;
   }
  }
  if(phase==="details"&&requests<24){
   const q=await rpc("everpath_quest_job_queue",{p_token:token,p_limit:24-requests});
   if(!Array.isArray(q.ids)||q.ids.length>24-requests)throw Error("Invalid detail queue");
   if(!q.ids.length){
    if(q.pending>0){status="retry-wait";wait=Math.max(60,Math.min(3600,Math.ceil((Date.parse(q.nextRetry)-Date.now())/1000)||300))}
    else status=q.deferred>0?"completed-with-deferred":"completed";
   }else for(const questId of q.ids){
    try{
     const p=await get("quests/"+questId),detail=normalizeQuest(p.data,questId);
     await rpc("everpath_stage_quest_detail",{p_id:questId,p_detail:detail,p_raw:p.data,p_meta:p.meta,p_build:p.meta.build});detailed++;consecutive=0;
    }catch(e){
     if(e instanceof Stop)throw e;
     const http=(e as {http?:number}).http;
     if(http&&[404,500,502,503,504].includes(http)){await rpc("everpath_defer_quest",{p_id:questId,p_http:http});deferred++;if(http!==404&&++consecutive>=2)throw new Stop("retry-wait",300,"Repeated upstream failures");continue}
     throw e;
    }
   }
  }
 }catch(e){
  if(e instanceof Stop){status=e.status;wait=e.wait;error=e.message==="Batch boundary"?null:e.message}
  else{status="retry-wait";wait=300;const message=e instanceof Error?e.message:"";error=e instanceof DOMException&&e.name==="TimeoutError"?"Provider request timeout":/^Archive RPC [a-z_]+ HTTP \d{3}$/.test(message)?message:/^Provider HTTP \d{3}$/.test(message)?message:/Invalid provider data|Quest identity mismatch/.test(message)?message:e instanceof TypeError?"Provider network or response error":"Transient worker or database error"}
 }
 const batch={phase,requests,indexed,detailed,deferred};
 try{await rpc("everpath_quest_job_finish",{p_token:token,p_status:status,p_wait_seconds:wait,p_batch:batch,p_error:error})}catch{return reply({error:"finish-unavailable"},503)}
 return reply({status,...batch});
});