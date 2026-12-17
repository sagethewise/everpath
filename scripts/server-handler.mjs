import {createHash} from 'node:crypto';
import {windowAllowed} from './api-window.mjs';
import {catalogCache} from './catalog-cache.mjs';
/** Web-standard production adapter. Public read-only services accept same-origin JSON requests only. */
import {sharedRecipeCatalog} from './shared-recipe-catalog.mjs';
import {createServerRoutes} from './server-routes.mjs';
const VERSION='2.12.0';
const KNOWN=new Set(['zone-npcs','zone-quests','vendor','quest-detail','trainer-details','world-updates','item-details','merchants-favor','trainers','instances','gathering','acquisition','collection-catalog','collection-source','mount-media','foreverdb-recipe','profession-skills','item-media','ah-explorer','ah-quote','travel','hunter-pets','coverage','observed-trainer']);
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
 const local=new Map();
 let routes=null;const cached=catalogCache();
 return async request=>{
  const route=requestRoute(request);
  if(route==='recipe-catalog')return sharedRecipeCatalog(request);
  if(route==='health')return ['GET','HEAD'].includes(request.method)?(request.method==='HEAD'?new Response(null,{status:200}):json({status:'ok',version:VERSION,configured:{blizzard:Boolean(env.BLIZZARD_CLIENT_ID&&env.BLIZZARD_CLIENT_SECRET),foreverdb:Boolean(env.FOREVERDB_API_KEY)},source:'Blizzard / ForeverDB.net',mode:env.VERCEL?'production-functions':'local'})):json({error:'Method not allowed'},405,{Allow:'GET, HEAD'});
  if(!KNOWN.has(route))return json({error:'Unknown Everpath endpoint'},404);
  if(request.method!=='POST')return json({error:'POST required'},405,{Allow:'POST'});
  if(!trustedOrigin(request))return json({error:'Same-origin request required'},403);
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return json({error:'JSON required'},415);
  try{
   const body=await readBody(request,route==='ah-explorer'||route==='ah-quote'?8192:1024);
   routes??=createRoutes();const handle=routes.get(route);if(!handle)return json({error:'Unknown Everpath endpoint'},404);
   return json(await cached(route,body,async input=>{
    if(env.API_WINDOW_KEY){
      const ip=request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
      if(!ip)throw Error('Missing request context')
      const now=Date.now()
      if(local.size>0)for(const [id,slot] of local)if(slot.until<=now)local.delete(id)
      const clientId=createHash('sha256').update(ip).digest('hex')
      const slot=local.get(clientId)
      if(!slot&&local.size>=1024)throw Error('Request limit')
      const current=slot&&slot.until>now?slot:{hits:0,until:now+60000}
      local.set(clientId,current)
      if(++current.hits>180||current.blocked)throw Error('Request limit')
      const allowed=await windowAllowed(ip,'catalog',env)
      if(allowed===false){current.blocked=true;throw Error('Request limit')}
      // Keep local protection during a counter outage.
      if(allowed===null&&current.hits>30)throw Error('Request limit')
    }
    return handle(input)
   }));
  }catch(error){const outcome=failure(error);if(outcome.status>=500)logger.error('Everpath source lookup unavailable',{route,status:outcome.status,providerStatus:Number(/HTTP (\d{3})/.exec(error instanceof Error?error.message:'')?.[1])||null});return json({error:outcome.message},outcome.status,outcome.status===429?{'Retry-After':'60'}:{});}
 };
}
