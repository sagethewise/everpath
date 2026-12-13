/** Web-standard production adapter. Public read-only services accept same-origin JSON requests only. */
import {sharedRecipeCatalog} from './shared-recipe-catalog.mjs';
import {createServerRoutes} from './server-routes.mjs';
const VERSION='2.12.0';
const KNOWN=new Set(['zone-npcs','zone-quests','vendor','quest-detail','trainer-details','world-updates','item-details','merchants-favor','trainers','instances','gathering','acquisition','collection-catalog','collection-source','mount-media','foreverdb-recipe','profession-skills','item-media','ah-explorer','ah-quote','travel','hunter-pets','coverage','observed-trainer','workshop-class']);
const json=(body,status=200,extra={})=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...extra}});
export function requestRoute(request){const u=new URL(request.url);return u.searchParams.get('route')??u.pathname.replace(/^\/__everpath\//,'')}
export function trustedOrigin(request){try{const target=new URL(request.url),origin=new URL(request.headers.get('origin')||'');return origin.origin===target.origin&&(target.protocol==='https:'||target.protocol==='http:'&&['localhost','127.0.0.1'].includes(target.hostname))}catch{return false}}
async function readBody(request,maxBytes){
 const contentLength=request.headers.get('content-length');if(contentLength!==null&&Number(contentLength)>maxBytes)throw Error('Request too large');
 if(!request.body)throw Error('Invalid JSON body');const reader=request.body.getReader(),parts=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel();throw Error('Request too large')}parts.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length}
 let body;try{body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{throw Error('Invalid JSON body')}
 if(!body||typeof body!=='object'||Array.isArray(body))throw Error('Invalid JSON object');return body;
}
function failure(error){
 const message=error instanceof Error?error.message:'Source lookup unavailable';
 if(/^(Invalid|Unsupported|Expected|Choose|Too many|Material quantity|Request too large)/.test(message))return {status:/Request too large/.test(message)?413:400,message};
 if(/FOREVERDB_API_KEY|credentials.*missing|Missing Blizzard|Local ForeverDB connection/i.test(message))return {status:503,message:'The live source connection is not configured. Saved catalogs and maps remain available.'};
 if(/402|429|budget|limit/i.test(message))return {status:429,message:'The source request limit was reached. Saved information remains available; retry later.'};
 return {status:502,message:'The source could not be reached. Saved information remains available.'};
}
export function createServerHandler({env=process.env,createRoutes=()=>createServerRoutes({env}),logger=console}={}){
 let routes=null;
 return async request=>{
  const route=requestRoute(request);
  if(route==='sync-class-snapshots')return syncClassSnapshots(request,env);
  if(route==='recipe-catalog')return sharedRecipeCatalog(request);
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='workshop-archive'){
   try{const {createWorkshopClassService}=await import('./workshop-class.mjs');const read=createWorkshopClassService({env,preferArchive:true,fetchImpl:async()=>{throw Error('Live fetch disabled for archive check')}}),classes=[];for(const className of ['druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior']){const r=await read({kind:'class',className});classes.push({className,source:r.dataSource,origin:r.archiveOrigin,build:r.build,stale:r.archiveStale,abilities:r.data.abilities.length,trees:r.data.talentTrees.length})}const r=await read({kind:'spell',id:17});return json({classes,spell:{id:r.data.id,source:r.dataSource,build:r.build,stale:r.archiveStale,cdn:Boolean(r.cdnIcon)}})}catch{return json({status:'archive-unavailable'},502)}
  }
  if(route==='health')return ['GET','HEAD'].includes(request.method)?(request.method==='HEAD'?new Response(null,{status:200}):json({status:'ok',version:VERSION,configured:{blizzard:Boolean(env.BLIZZARD_CLIENT_ID&&env.BLIZZARD_CLIENT_SECRET),foreverdb:Boolean(env.FOREVERDB_API_KEY)},source:'Blizzard / ForeverDB.net',mode:env.VERCEL?'production-functions':'local'})):json({error:'Method not allowed'},405,{Allow:'GET, HEAD'});
  if(!KNOWN.has(route))return json({error:'Unknown Everpath endpoint'},404);
  if(request.method!=='POST')return json({error:'POST required'},405,{Allow:'POST'});
  if(!trustedOrigin(request))return json({error:'Same-origin request required'},403);
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return json({error:'JSON required'},415);
  try{
   const body=await readBody(request,route==='ah-explorer'||route==='ah-quote'?8192:1024);
   routes??=createRoutes();const handle=routes.get(route);if(!handle)return json({error:'Unknown Everpath endpoint'},404);
   return json(await handle(body));
  }catch(error){const outcome=failure(error);if(outcome.status>=500)logger.error('Everpath source lookup unavailable',{route,status:outcome.status,providerStatus:Number(/HTTP (\d{3})/.exec(error instanceof Error?error.message:'')?.[1])||null});return json({error:outcome.message},outcome.status,outcome.status===429?{'Retry-After':'60'}:{});}
 };
}

// Explicit staging sync. No public reads or automatic schedule.
async function syncClassSnapshots(request,env){
 if(env.VERCEL_ENV!=='preview'||env.VERCEL_GIT_COMMIT_REF!=='feature/everpath-class-workshop')return json({error:'Not found'},404);
 if(request.method!=='POST')return json({error:'POST required'},405,{Allow:'POST'});
 const {timingSafeEqual}=await import('node:crypto');
 const expected=Buffer.from('Bearer '+(env.CRON_SECRET||''));
 const supplied=Buffer.from(request.headers.get('authorization')||'');
 if(!env.CRON_SECRET||expected.length!==supplied.length||!timingSafeEqual(expected,supplied))return json({error:'Unauthorized'},401);
 const key=env.SUPABASE_SECRET_KEY;
 if(!key||!env.FOREVERDB_API_KEY)return json({error:'Missing server configuration'},503);
 const base='https://sabqnocmojsvqchufplj.supabase.co';
 if((env.NEXT_PUBLIC_SUPABASE_URL||'').replace(/\/$/,'')!==base)return json({error:'Unexpected database configuration'},503);
 const db=async(path,body,method='POST',prefer='return=representation')=>{
  const res=await fetch(base+'/rest/v1/'+path,{method,headers:{apikey:key,'Content-Type':'application/json',Prefer:prefer},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw Error('Database HTTP '+res.status);
  return res.status===204?null:await res.json();
 };
 const names=['druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior'];
 let run;
 try{
  const rows=await db('rpc/everpath_begin_sync',{});run=rows;
  if(!Number.isSafeInteger(run))throw Error('Invalid run ID');
 }catch{return json({error:'Unable to start database sync'},502)}
 const results=[];
 for(const className of names){
  try{
   const {createWorkshopClassService}=await import('./workshop-class.mjs');
   const raw=await createWorkshopClassService({env})({kind:'class',className});
   if(!raw.data||!Object.keys(raw.data).length||raw.pagination?.hasMore||raw.pagination?.next||raw.pagination?.nextOffset!=null)throw Error('Incomplete source data');
   const payload={data:raw.data,build:raw.build,pagination:raw.pagination,attribution:raw.attribution,attributionUrl:raw.attributionUrl,attributionRequired:raw.attributionRequired};
   await db('rpc/everpath_stage_class',{p_run:run,p_class:className,p_build:raw.build==null?null:JSON.stringify(raw.build).slice(0,200),p_payload:payload});
   results.push({className,status:'staged'});
  }catch(e){results.push({className,status:'failed',httpStatus:Number(/HTTP (\d{3})/.exec(e.message)?.[1])||null});if(/HTTP (402|429)|budget/i.test(e.message))break}
 }
 const count=results.filter(x=>x.status==='staged').length;
 try{await db('rpc/everpath_finish_sync',{p_run:run,p_status:count===9?'success':count?'partial':'failed',p_details:{results}})}catch{return json({error:'Unable to finalize run',run,results},502)}
 return json({run,staged:count,expected:9,results},count===9?200:502);
}
