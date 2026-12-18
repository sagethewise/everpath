/** One shared free-tier guard for this local server; never stores API keys or API records on disk. */
import {readFile,mkdir,writeFile,rename} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {createProviderBudget} from './provider-budget-rpc.mjs';
import {productionCache} from './production-cache.mjs';
function validJsonBody(body){try{const value=JSON.parse(body);return value!==null&&typeof value==='object'&&!value.error&&value.ok!==false&&value.partial!==true}catch{return false}}
export function createForeverFetch({fetchImpl=fetch,now=Date.now,minuteLimit=25,dayLimit=4500,ledgerFile=null,cacheMs=300000,sharedCache=null,globalBudget=null}={}){
 const recent=[],cache=new Map(),pending=new Map();let ledger={day:'',count:0,blockedUntil:0},lock=Promise.resolve();
 const loaded=ledgerFile?readFile(ledgerFile,'utf8').then(s=>{const j=JSON.parse(s);if(typeof j.day==='string'&&Number.isSafeInteger(j.count)&&j.count>=0)ledger={day:j.day,count:j.count,blockedUntil:Number(j.blockedUntil)||0}}).catch(()=>{}):Promise.resolve();
 const day=()=>new Date(now()).toISOString().slice(0,10),reset=()=>Date.parse(day()+'T00:00:00Z')+86400000;
 async function save(){if(!ledgerFile)return;await mkdir(dirname(ledgerFile),{recursive:true});await writeFile(ledgerFile+'.tmp',JSON.stringify(ledger));await rename(ledgerFile+'.tmp',ledgerFile)}
 const serial=fn=>{const work=lock.then(fn);lock=work.catch(()=>{});return work};
 const limited=(message,until)=>new Response(JSON.stringify({error:'local_free_tier_budget',message}),{status:429,headers:{'Content-Type':'application/json','Retry-After':String(Math.max(1,Math.ceil((until-now())/1000)))}});
 return async function guarded(input,init={}){
  const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);
  if(u.origin!=='https://foreverdb.net'||!u.pathname.startsWith('/api/v1/')||(init.method??'GET').toUpperCase()!=='GET')return fetchImpl(input,init);
  if(init.signal?.aborted)throw init.signal.reason;
  if(process.env.VERCEL){const headers=new Headers(init.headers);headers.set('User-Agent','Everpath/2.12 (+https://everpath.zindangunlukleri.com)');init={...init,headers};}
  const credential=new Headers(init.headers).get('X-API-Key')??'';
  const key=createHash('sha256').update(credential+'\n'+u.href).digest('hex');
  const old=cache.get(key);if(old&&now()-old.at<cacheMs)return old.response.clone();
  if(pending.has(key))return (await pending.get(key)).clone();
  if(pending.size>=64)return limited('The source is busy. Saved information remains available.',now()+60000);
  const work=(async()=>{
   // Runtime Cache is regional and ephemeral; it is not an atomic account-wide quota counter.
   if(sharedCache){const saved=await sharedCache.get('response:'+key);if(saved&&saved.status===200&&typeof saved.body==='string'&&Buffer.byteLength(saved.body)<=1000000&&Number.isFinite(saved.at)&&now()-saved.at>=0&&now()-saved.at<cacheMs&&validJsonBody(saved.body))return new Response(saved.body,{headers:{'Content-Type':'application/json'}});const blocked=await sharedCache.get('cooldown');if(typeof blocked?.until==='number'&&now()<blocked.until)return limited('The source asked us to wait. Saved information remains available.',blocked.until)}
   const denied=await serial(async()=>{await loaded;if(ledger.day!==day())ledger={day:day(),count:0,blockedUntil:0};while(recent.length&&recent[0]<=now()-60000)recent.shift();
    if(now()<ledger.blockedUntil)return limited('The source asked us to wait. Saved information remains available.',ledger.blockedUntil);
    if(ledger.count>=dayLimit)return limited('The local daily safety budget is used. Try again after the UTC reset.',reset());
    if(recent.length>=minuteLimit)return limited('The local minute budget is used. Please wait before checking another source.',recent[0]+60000);
    ledger.count++;recent.push(now());await save();return null;
   });if(denied)return denied;
   if(globalBudget){let allowed=null;try{allowed=await globalBudget()}catch{}if(allowed!==true)return limited('The shared source budget is unavailable or exhausted. Saved information remains available.',now()+60000);}
   if(init.signal?.aborted)throw init.signal.reason;
   const response=await fetchImpl(input,init);
   if(response.status===402||response.status===429)await serial(async()=>{const raw=response.headers.get('Retry-After');const seconds=Number(raw);const until=raw&&Number.isFinite(seconds)?now()+Math.max(1,seconds)*1000:raw?Date.parse(raw):NaN;ledger.blockedUntil=response.status===402?reset():Math.max(now()+60000,Number.isFinite(until)?until:0);await save();if(sharedCache)await sharedCache.set('cooldown',{until:ledger.blockedUntil},Math.max(1,Math.ceil((ledger.blockedUntil-now())/1000)))});
   if(response.ok){const size=Number(response.headers.get('Content-Length'));if(!size||size<=2000000){const copy=response.clone();const bytes=await copy.arrayBuffer();const body=new TextDecoder().decode(bytes);if(bytes.byteLength<=2000000&&validJsonBody(body)){if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(key,{at:now(),response:new Response(bytes,{status:response.status,headers:response.headers})});if(sharedCache&&bytes.byteLength<=1000000)await sharedCache.set('response:'+key,{at:now(),status:response.status,body},Math.max(1,Math.floor(cacheMs/1000)))}}}
   return response;
  })();pending.set(key,work);try{return (await work).clone()}finally{pending.delete(key)}
 };
}
export const foreverFetch=createForeverFetch({ledgerFile:process.env.VERCEL?null:resolve('imports/runtime/forever-usage.json'),sharedCache:productionCache(),globalBudget:process.env.VERCEL?createProviderBudget():null});
