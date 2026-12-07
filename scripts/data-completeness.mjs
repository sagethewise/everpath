import {egWorld,observedNpcs,observedQuests,mergeNpcRecords,mergeQuestRecords,observedVendor,observedGathering,travelData,hunterPetData} from './world-data.mjs';
import {foreverFetch} from './forever-budget.mjs';
import {localEndpoint} from './zone-npcs.mjs';
import report from '../src/data/data-coverage.json' with {type:'json'};
const matches=(a,b)=>String(a??'').toLowerCase().replace(/[^a-z0-9]/g,'')===String(b??'').toLowerCase().replace(/[^a-z0-9]/g,'');
const validZone=z=>{if(typeof z!=='string'||z.length>90||/[^\w\s'’\-]/.test(z))throw Error('Invalid zone');return z};
const errorState=e=>/402|429|budget|limit/i.test(e.message)?'limited':/KEY|configured|missing/i.test(e.message)?'not-configured':'unavailable';
export function cumulativeRoutes({env=process.env,npcs,quests,vendor,trainers,quest,gathering,fetchImpl=foreverFetch}){
 const withSource=async(remote,local,merge,key)=>{let response=null,reason=null;try{response=await remote()}catch(e){reason=errorState(e)}const records=merge(response?.[key]??[],local);if(!response&&!local.length&&reason==='not-configured')throw Error('FOREVERDB_API_KEY is missing');return {...response,[key]:records,partial:true,sourceStatus:{foreverdb:response?(response.status??'available'):reason,egLink:'saved-observations'},coverage:{...response?.coverage,foreverdbReturned:response?.[key]?.length??0,egLinkReturned:local.length,merged:records.length,upstreamComplete:response?.partial===false},attributionUrl:'https://foreverdb.net',sourceUrl:egWorld.source}};
 return {
  npcs:async b=>{validZone(b.zone);return {...await withSource(()=>npcs(b.zone),observedNpcs(b.scope==='all'?'':b.zone),mergeNpcRecords,'records'),zone:b.zone}},
  quests:async b=>{validZone(b.zone);return {...await withSource(()=>quests(b.zone),observedQuests(b.scope==='all'?'':b.zone),mergeQuestRecords,'quests'),zone:b.zone}},
  trainers:async b=>{validZone(b.zone??'');const training=b.training??'all';if(!['all','class','weapon','alchemy','blacksmithing','enchanting','engineering','leatherworking','tailoring','herbalism','mining','skinning','cooking','first-aid','fishing','lockpicking'].includes(training))throw Error('Invalid training profession');const local=observedNpcs(b.scope==='all'?'':b.zone??'',training).filter(n=>n.roles.some(r=>/trainer/i.test(r)));return {...await withSource(()=>training==='class'||training==='weapon'?Promise.resolve({records:[],status:'not-supported-by-this-provider'}):trainers({...b,zone:b.scope==='all'?'':b.zone,training:training==='lockpicking'?'all':training}),local,(a,c)=>mergeNpcRecords(a.filter(n=>training==='class'||training==='weapon'?n.trainingKind===training:training==='lockpicking'?(n.trainingSlugs??[]).includes(training):true),c),'records'),zone:b.zone??''}},
  vendor:async b=>{const saved=observedVendor(b);if(b.source==='eg'&&saved)return saved;let live;try{live=await vendor(b)}catch(e){if(!saved)throw e;return {...saved,sourceStatus:{foreverdb:errorState(e),egLink:'saved-observations'}}}if(!saved)return live;return {...live,observedInventory:saved,sourceStatus:{foreverdb:'available',egLink:'saved-observations'}}},
  quest:async b=>{if(!Number.isSafeInteger(b.id)||b.id<1)throw Error('Invalid quest ID');const saved=egWorld.quests.find(q=>q.id===b.id);let live;try{live=await quest(b)}catch(e){if(!saved)throw e;return {quest:{...saved,zone:saved.starts[0]?.zone??saved.ends[0]?.zone??'',knownInForever:true,source:'EG Link · observed quest interaction',sourceUrl:egWorld.source},sourceStatus:{foreverdb:errorState(e),egLink:'saved-observations'}}}return saved?{...live,quest:mergeQuestRecords([live.quest],[saved])[0]}:live},
  gathering:async b=>{const value=await gathering(b.profession,b.zone??'',b.mapId??null),extra=observedGathering(b.profession,b.zone??'');return {...value,resources:[...(value.resources??[]),...extra.map(r=>({...r,name:`${r.name} · EG observation`}))],sourceStatus:{foreverdb:value.status,egLink:'saved-observations'},partial:true}},
  observedTrainer:async b=>{if(!Number.isSafeInteger(b.id)||b.id<1)throw Error('Invalid trainer ID');return {record:egWorld.trainers.find(t=>t.id===b.id)??null}},
  travel:async b=>travelData(b),hunterPets:async b=>hunterPetData(b),
  coverage:async b=>{
   if(b.live!==undefined&&typeof b.live!=='boolean')throw Error('Invalid live audit');
   let sourceCheck=null;
   if(b.live){if(!env.FOREVERDB_API_KEY)sourceCheck={status:'not-configured',totals:null};else try{const r=await fetchImpl('https://foreverdb.net/api/v1/meta',{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json','User-Agent':'Everpath-Data-Coverage/1.0'},signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(`ForeverDB HTTP ${r.status}`);const j=await r.json(),d=j.data??{},totals={};const collect=(value,prefix='')=>{for(const [k,v]of Object.entries(value??{})){if(!/^[a-zA-Z][a-zA-Z0-9_]{0,50}$/.test(k))continue;if(typeof v==='number'&&Number.isFinite(v)&&v>=0)totals[prefix+k]=v;else if(!prefix&&v&&typeof v==='object'&&!Array.isArray(v))collect(v,k+'.')}};collect(d);sourceCheck={status:'available',build:typeof j.meta?.build==='string'?j.meta.build:null,checkedAt:new Date().toISOString(),totals}}catch(e){sourceCheck={status:errorState(e),totals:null}}}
   return {...report,configured:{foreverdb:Boolean(env.FOREVERDB_API_KEY),blizzard:Boolean(env.BLIZZARD_CLIENT_ID&&env.BLIZZARD_CLIENT_SECRET)},sourceCheck};
  }
 };
}
export function completenessPlugin(){return {name:'everpath-data-completeness',apply:'serve',async configureServer(server){
 if(typeof process.loadEnvFile==='function')try{process.loadEnvFile('.env')}catch{}
 const {createServerRoutes}=await import('./server-routes.mjs');const routes=createServerRoutes({env:{...process.env}});
 for(const name of ['zone-npcs','zone-quests','vendor','trainers','quest-detail','gathering','travel','hunter-pets','coverage','observed-trainer'])localEndpoint(server,`/__everpath/${name}`,routes.get(name));
}}}
