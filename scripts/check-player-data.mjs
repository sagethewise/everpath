#!/usr/bin/env node
/** Read-only capability check. Never writes credentials or complete provider responses. */
import {mkdir,writeFile} from 'node:fs/promises';
const live=process.argv.includes('--live');
if(typeof process.loadEnvFile==='function')try{process.loadEnvFile('.env')}catch{}
const shape=(value,depth=0)=>Array.isArray(value)?{type:'array',length:value.length,first:depth<3&&value.length?shape(value[0],depth+1):null}:value&&typeof value==='object'?{type:'object',fields:Object.keys(value),children:depth<3?Object.fromEntries(Object.entries(value).filter(([,v])=>v&&typeof v==='object').slice(0,12).map(([k,v])=>[k,shape(v,depth+1)])):{}}:{type:value===null?'null':typeof value};
const report={version:'2.5.0',checkedAt:new Date().toISOString(),mode:live?'live':'offline',source:'ForeverDB.net',documentation:'https://foreverdb.net/developers',authenticated:live&&Boolean(process.env.FOREVERDB_API_KEY),capabilities:{gathering:'documented zone-to-node summaries; exact individual spawn coordinates are not documented here',mountItems:'documented item details + vendor inventories, joined by itemId when a seller reference is known',completeMountCatalog:'no dedicated documented ForeverDB mount endpoint',companionPetAcquisition:'no dedicated documented companion acquisition endpoint; existing Blizzard index has no sources',hunterPets:'separate from companion pets; no dedicated endpoint listed in the inspected API documentation',auctionPrices:'Blizzard feed, not a ForeverDB price endpoint'},responses:[],credentialsIncluded:false,rawResponsesStored:false};
let stopped=false;
async function get(path,params={}){
 if(stopped)return null;
 const url=new URL('https://foreverdb.net'+path);for(const [k,v] of Object.entries(params))url.searchParams.set(k,String(v));
 try{const r=await fetch(url,{headers:{'X-API-Key':process.env.FOREVERDB_API_KEY,Accept:'application/json','User-Agent':'Everpath-Player-Data-Check/2.5'},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!r.ok){report.responses.push({path,status:r.status});if([402,429].includes(r.status))stopped=true;return null}
  const json=await r.json();report.responses.push({path,status:200,shape:shape(json.data),build:typeof json.meta?.build==='string'?json.meta.build:null});return json.data;
 }catch{report.responses.push({path,status:'network-or-schema-error'});return null}
}
if(report.authenticated){
 await get('/api/v1/items/269671');
 await get('/api/v1/gathering/herbalism',{zone:'Teldrassil'});
 const vendors=await get('/api/v1/vendors',{q:'Genn Fairweather',limit:25});
 const rows=Array.isArray(vendors)?vendors:vendors?.vendors??[];
 const candidate=rows.find(v=>v.name==='Genn Fairweather'&&Number.isSafeInteger(v.id));
 if(candidate)await get(`/api/v1/vendors/${candidate.id}`);
}
if(live&&!report.authenticated)report.notice='Local ForeverDB key missing. No network requests were made.';
await mkdir('imports',{recursive:true});const target='imports/player-data-capabilities-v2.5.json';await writeFile(target,JSON.stringify(report,null,2)+'\n');console.log(`Saved ${target}; ${report.responses.length} requests. Credentials and raw provider responses are not included.`);
