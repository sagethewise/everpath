import pets from '../src/data/blizzard-pets.json' with {type:'json'};
import mounts from '../src/data/blizzard-mounts.json' with {type:'json'};
import links from '../src/data/collection-item-links.json' with {type:'json'};
import swift from '../src/data/mount-acquisition-reference.json' with {type:'json'};
import {collectionFields} from './collection-fields.mjs';
import {createAcquisitionService} from './collection-acquisition.mjs';
import {localEndpoint} from './zone-npcs.mjs';
const positive=v=>Number.isSafeInteger(v)&&v>0&&v<=100000000;
export function createCollectionService({env=process.env,fetchImpl=fetch,now=Date.now,acquisition=createAcquisitionService({env}),snapshots={pet:pets.pets,mount:mounts.mounts},references=links}={}){
 const region=(env.BLIZZARD_REGION||'eu').toLowerCase();if(!['eu','us','kr','tw'].includes(region))throw Error('Invalid Blizzard region');
 const namespace=`static-forever-${region}`,catalogs=new Map(),cache=new Map(),pending=new Map();let token=null,expires=0,authPending=null;
 const configured=Boolean(env.BLIZZARD_CLIENT_ID&&env.BLIZZARD_CLIENT_SECRET);
 function kind(v){if(!['pet','mount'].includes(v))throw Error('Invalid collection type');return v}
 async function auth(){if(token&&now()<expires)return token;if(authPending)return authPending;authPending=(async()=>{const r=await fetchImpl('https://oauth.battle.net/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(`${env.BLIZZARD_CLIENT_ID}:${env.BLIZZARD_CLIENT_SECRET}`).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'client_credentials'}),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Blizzard connection unavailable');const j=await r.json();if(typeof j.access_token!=='string'||!j.access_token)throw Error('Blizzard authentication invalid');token=j.access_token;expires=now()+Math.max(30000,(Number(j.expires_in)||3600)*1000-60000);return token})();try{return await authPending}finally{authPending=null}}
 async function get(path){const prior=cache.get(path);if(prior&&now()-prior.at<1800000)return prior.data;if(pending.has(path))return pending.get(path);const work=(async()=>{const u=new URL(`https://${region}.api.blizzard.com${path}`);u.searchParams.set('namespace',namespace);u.searchParams.set('locale','en_GB');const r=await fetchImpl(u,{headers:{Authorization:`Bearer ${await auth()}`,Accept:'application/json'},signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error(`Blizzard collection lookup unavailable (HTTP ${r.status})`);const data=await r.json();if(cache.size>=300)cache.delete(cache.keys().next().value);cache.set(path,{data,at:now()});return data})();pending.set(path,work);try{return await work}finally{pending.delete(path)}}
 async function catalog({kind:rawKind}){const k=kind(rawKind);if(!configured)return {configured:false,namespace,entries:snapshots[k].map(({id,name})=>({id,name})),saved:true};const raw=await get(`/data/wow/${k}/index`),rows=raw[k==='pet'?'pets':'mounts'];if(!Array.isArray(rows)||!rows.length)throw Error('Collection index unavailable; saved catalog retained');const seen=new Set();const entries=rows.filter(r=>positive(r?.id)&&typeof r.name==='string'&&r.name.trim()&&!seen.has(r.id)&&seen.add(r.id)).map(r=>({id:r.id,name:r.name.trim().slice(0,180)}));if(!entries.length)throw Error('Collection index contained no valid entries');catalogs.set(k,new Map(entries.map(e=>[e.id,e])));return {configured:true,namespace,entries,saved:false};}
 async function entity(k,id){const saved=snapshots[k].find(e=>e.id===id);if(catalogs.has(k)){const current=catalogs.get(k).get(id);if(!current)throw Error('Invalid collection ID');return saved?.name===current.name?saved:current}if(saved)return saved;if(!configured)throw Error('Invalid collection ID');if(!catalogs.has(k))await catalog({kind:k});const entry=catalogs.get(k).get(id);if(!entry)throw Error('Invalid collection ID');return entry}
 async function source({kind:rawKind,id,checkItem=false,candidateItemId=null}){const k=kind(rawKind);if(!positive(id))throw Error('Invalid collection ID');const entry=await entity(k,id);let fields=collectionFields(entry,{...entry,item:{id:entry.itemId??entry.mountItemId},source:entry.sourceType?{name:entry.source,type:entry.sourceType,description:entry.sourceDescription}:entry.source}),blizzardError=null;
  if(configured)try{const detail=await get(`/data/wow/${k}/${id}`);const fresh=collectionFields(entry,detail);if(fresh)fields=fresh;else blizzardError='The source returned a different collection identity.'}catch{blizzardError='The latest Blizzard details could not be loaded.'}
  const link=(references[k==='pet'?'pets':'mounts']??[]).find(r=>r.id===entry.id&&r.name===entry.name);
  const reference=(link?{...link,contacts:[...(link.contacts??[]),...(link.contactKeys??[]).flatMap(key=>references.contacts?.[key]?[references.contacts[key]]:[])]}:null)??(k==='mount'&&entry.name===swift.name?{...swift,itemId:swift.id,contacts:swift.sources,method:'Vendor',evidence:'published-reference'}:null);
  const itemId=fields?.itemId??reference?.itemId??null;
  const result={id:entry.id,name:entry.name,kind:k,namespace,configured,fields,blizzardError,itemId,itemLinkEvidence:fields?.itemId?'forever-api':reference?'reference':null,reference,item:null,partial:false,lookupError:null,candidates:[],attributionUrl:'https://foreverdb.net'};
  if(!checkItem)return result;
  if(!env.FOREVERDB_API_KEY){result.lookupError='Live item sources are not connected yet. Saved references remain available.';return result}
  try{
   // Unmapped item names are suggestions only; the user explicitly chooses an item to inspect.
   if(!itemId){const searched=await acquisition({action:'search',q:entry.name});result.candidates=searched.items.slice(0,10);if(candidateItemId!==null){if(!positive(candidateItemId)||!result.candidates.some(i=>i.id===candidateItemId))throw Error('Invalid source item selection');const checked=await acquisition({action:'detail',itemId:candidateItemId});result.item=checked.item;result.partial=checked.partial;result.itemLinkEvidence='user-selected-item'}return result}
   if(candidateItemId!==null&&candidateItemId!==itemId)throw Error('Invalid source item selection');
   const checked=await acquisition({action:'detail',itemId},reference?.contacts??[]);result.item=checked.item;result.partial=checked.partial;
  }catch(e){if(/^Invalid/.test(e.message))throw e;result.lookupError=/402|429|limit|budget/i.test(e.message)?'The source request limit was reached. Saved information remains available; try again later.':'Item sources could not be checked. Saved references remain available.'}
  return result;
 }
 return {catalog,source};
}
export function collectionSourcePlugin(){return {name:'everpath-collection-source',apply:'serve',configureServer(server){if(typeof process.loadEnvFile==='function')try{process.loadEnvFile('.env')}catch{}const service=createCollectionService({env:{...process.env}});localEndpoint(server,'/__everpath/collection-catalog',service.catalog);localEndpoint(server,'/__everpath/collection-source',service.source)}}}
