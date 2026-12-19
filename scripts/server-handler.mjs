import {createHash} from 'node:crypto';
import {normalizeClientIp} from './client-ip.mjs';
import {windowAllowed} from './api-window.mjs';
import {createApiBudget} from './api-budget-rpc.mjs';
import {catalogCache} from './catalog-cache.mjs';
/** Web-standard production adapter. Public read-only services accept same-origin JSON requests only. */
import {sharedRecipeCatalog} from './shared-recipe-catalog.mjs';
import {createServerRoutes} from './server-routes.mjs';
const KNOWN=new Set(['zone-npcs','zone-quests','vendor','quest-detail','trainer-details','world-updates','item-details','merchants-favor','trainers','instances','gathering','acquisition','collection-catalog','collection-source','mount-media','foreverdb-recipe','profession-skills','item-media','ah-explorer','ah-quote','travel','hunter-pets','coverage','observed-trainer','addon-coverage']);
const json=(body,status=200,extra={})=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow',...extra}});
export function requestRoute(request){const u=new URL(request.url);const routes=u.searchParams.getAll('route');if(routes.length>1)return '';const direct=u.pathname.startsWith('/__everpath/')?u.pathname.slice(12):null;if(direct!==null)return routes.length&&routes[0]!==direct?'':direct;return u.pathname==='/api/everpath'?routes[0]??'':''}
export function trustedOrigin(request){try{const target=new URL(request.url),origin=new URL(request.headers.get('origin')||'');return origin.origin===target.origin&&(target.protocol==='https:'||target.protocol==='http:'&&['localhost','127.0.0.1'].includes(target.hostname))}catch{return false}}
async function readBody(request,maxBytes,timeoutMs){
 const contentLength=request.headers.get('content-length');if(contentLength!==null){if(!/^\d+$/.test(contentLength))throw Error('Invalid JSON body');if(Number(contentLength)>maxBytes)throw Error('Request too large');}
 if(!request.body)throw Error('Invalid JSON body');const reader=request.body.getReader(),parts=[];let size=0;
 let timer;const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Request body timeout')),timeoutMs)});
 try{while(true){const {done,value}=await Promise.race([reader.read(),deadline]);if(done)break;size+=value.byteLength;if(size>maxBytes)throw Error('Request too large');parts.push(value)}}catch(error){void reader.cancel().catch(()=>{});throw error}finally{clearTimeout(timer);reader.releaseLock()}
 const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length}
 let body;try{body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{throw Error('Invalid JSON body')}
 if(!body||typeof body!=='object'||Array.isArray(body))throw Error('Invalid JSON object');
 const stack=[[body,0]];let nodes=0;while(stack.length){const [value,depth]=stack.pop();if(++nodes>2048||depth>12)throw Error('Invalid JSON structure');if(value&&typeof value==='object'){for(const key of Object.keys(value)){if(['__proto__','prototype','constructor'].includes(key))throw Error('Invalid JSON structure');stack.push([value[key],depth+1]);}}}return body;
}
function failure(error){
 const message=error instanceof Error?error.message:'Source lookup unavailable';
 if(message==='Request body timeout')return {status:408,message:'Request body timeout'};
 if(message==='Missing request context')return {status:403,message:'Invalid request context'};
 if(/^(Invalid|Unsupported|Expected|Choose|Too many|Material quantity|Request too large)/.test(message))return message==='Request too large'?{status:413,message:'Request too large'}:{status:400,message:'Invalid request parameters'};
 if(/FOREVERDB_API_KEY|credentials.*missing|Missing Blizzard|Local ForeverDB connection/i.test(message))return {status:503,message:'The live source connection is not configured. Saved catalogs and maps remain available.'};
 if(/402|429|budget|limit/i.test(message))return {status:429,message:'The source request limit was reached. Saved information remains available; retry later.'};
 return {status:502,message:'The source could not be reached. Saved information remains available.'};
}
export function createServerHandler({env=process.env,createRoutes=()=>createServerRoutes({env}),logger=console,checkWindow=windowAllowed,checkGlobal=env.VERCEL&&['production','preview'].includes(env.VERCEL_ENV)?createApiBudget({env}):null,now=Date.now,maxActive=32,maxMissesPerMinute=240,maxFallbackPerMinute=60,bodyTimeoutMs=3000,maxReading=32}={}){
 const local=new Map();
 let routes=null;const cached=catalogCache(now);
 let reading=0,active=0,misses=0,fallbackMisses=0,windowEnd=0;
 function admitWork(){const t=now();if(t>=windowEnd){windowEnd=t+60000;misses=0;fallbackMisses=0;}if(active>=maxActive||misses>=maxMissesPerMinute)throw Error('Request limit');misses++;active++;}

 // Cheap instance guard counts every accepted request, including cache hits.
 // The existing shared catalog counter still counts only upstream/cache-miss work.
 function admit(request){
  if(!env.VERCEL&&!env.API_WINDOW_KEY)return null;
  const ip=normalizeClientIp(request.headers.get('x-vercel-forwarded-for'));
  if(!ip)throw Error('Missing request context');
  const time=now();
  const clientId=createHash('sha256').update(ip).digest('hex');
  let slot=local.get(clientId);
  if(!slot||slot.until<=time){
   if(local.size>=1024)for(const [id,v] of local)if(v.until<=time)local.delete(id);
   if(!local.has(clientId)&&local.size>=1024)throw Error('Request limit');
   slot={hits:0,misses:0,until:time+60000,blocked:false};
   local.set(clientId,slot);
  }
  if(++slot.hits>180||slot.blocked)throw Error('Request limit');
  return {ip,slot};
 }
 return async request=>{
  const route=requestRoute(request);
  if(route==='health')return ['GET','HEAD'].includes(request.method)?(request.method==='HEAD'?new Response(null,{status:200,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'}}):json({status:'ok'})):json({error:'Method not allowed'},405,{Allow:'GET, HEAD'});
  if(route==='recipe-catalog'){
   if(!['GET','HEAD'].includes(request.method))return json({error:'GET required'},405,{Allow:'GET, HEAD'});
   try{admit(request);const response=await sharedRecipeCatalog(request);response.headers.set('X-Robots-Tag','noindex, nofollow');return response}
   catch(error){const outcome=failure(error);return json({error:outcome.message},outcome.status,outcome.status===429?{'Retry-After':'60'}:{})}
  }
  if(!KNOWN.has(route))return json({error:'Unknown Everpath endpoint'},404);
  if(request.method!=='POST')return json({error:'POST required'},405,{Allow:'POST'});
  if(!trustedOrigin(request))return json({error:'Same-origin request required'},403);
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return json({error:'JSON required'},415);
  try{
   const client=admit(request);
   if(reading>=maxReading)throw Error('Request limit');
   let body;reading++;try{body=await readBody(request,route==='ah-explorer'||route==='ah-quote'?8192:1024,bodyTimeoutMs)}finally{reading--;}
   routes??=createRoutes();const handle=routes.get(route);if(!handle)return json({error:'Unknown Everpath endpoint'},404);
   let cacheOutcome='BYPASS';
   return json(await cached(route,body,async input=>{
    if(client)admitWork();
    try{if(client){
     const {ip,slot}=client;
     ++slot.misses;
     // Missing key or counter outage must never disable the local fallback.
     const allowed=env.API_WINDOW_KEY?await checkWindow(ip,'catalog',env):null;
     if(allowed===false){slot.blocked=true;throw Error('Request limit')}
     if(allowed===null&&(slot.misses>30||++fallbackMisses>maxFallbackPerMinute))throw Error('Request limit');
    }
    if(checkGlobal){let allowed=null;try{allowed=await checkGlobal()}catch{}if(allowed!==true)throw Error('Request limit');}
    return await handle(input)
    }finally{if(client)active--;}
   }, outcome=>{cacheOutcome=outcome}),200,env.VERCEL_ENV==='preview'?{'X-Everpath-Catalog-Cache':cacheOutcome}:{});
  }catch(error){const outcome=failure(error);if(outcome.status>=500)logger.error('Everpath source lookup unavailable',{route,status:outcome.status,providerStatus:Number(/HTTP (\d{3})/.exec(error instanceof Error?error.message:'')?.[1])||null});return json({error:outcome.message},outcome.status,outcome.status===429?{'Retry-After':'60'}:{});}
 };
}
