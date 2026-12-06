/** Optional local diagnostics: counts and shapes only, never credentials/raw provider records. */
import {writeFile,mkdir} from 'node:fs/promises';
import {createGatheringService} from './gathering-atlas.mjs';
import {createWorldAtlasService} from './world-atlas.mjs';
if(typeof process.loadEnvFile==='function')try{process.loadEnvFile('.env')}catch{}
const env={...process.env},gather=createGatheringService({env}),world=createWorldAtlasService({env}),report={version:'2.8.0',generatedAt:new Date().toISOString(),configured:Boolean(env.FOREVERDB_API_KEY),mode:env.FOREVERDB_API_KEY?'attempted-live-lookups':'offline-no-key',checks:[]};
const inspect=async(label,fn,summary)=>{try{report.checks.push({lookup:label,ok:true,...summary(await fn())})}catch(e){report.checks.push({lookup:label,ok:false,error:e?.name==='TimeoutError'?'timeout':'upstream lookup unavailable'})}};
for(const zone of ['Teldrassil','Durotar'])await inspect(`mining:${zone}`,()=>gather('mining',zone),r=>({status:r.status,diagnostic:r.diagnostic,fields:r.fields,matched:r.resources.length,resources:r.resources.map(v=>({name:v.name,skill:v.skill,reportedPositions:v.positions?.length??0}))}));
await inspect('dungeons',()=>world.instances(),r=>({status:r.status,partial:r.partial,returned:r.instances.length,withRegion:r.instances.filter(v=>v.zone).length,withEntrance:r.instances.filter(v=>v.coordinates).length}));
await inspect('profession trainers:Teldrassil',()=>world.trainers({zone:'Teldrassil'}),r=>({status:r.status,partial:r.partial,coverage:r.coverage,returned:r.records.length}));

// Audit all registered maps without consuming the provider's live API quota.
import herbReference from '../src/data/gathering-reference.json' with {type:'json'};
const offlineGather=createGatheringService({env:{},fetchImpl:()=>{throw Error('Offline audit must not access network')}});
report.gatheringCoverage={mode:'saved-reference-only',zones:herbReference.data.zones.length,professions:{}};
for(const profession of ['herbalism','mining','skinning','fishing']){
 const rows=[];
 for(const zone of herbReference.data.zones){
  const result=await offlineGather(profession,zone.name,zone.mapId??null);
  const resources=result.resources.map(resource=>{
   const positions=resource.positions??[];
   return {name:resource.name,searchAreas:positions.filter(p=>p.positionKind==='search-area').length,sourcePositions:positions.filter(p=>p.positionKind==='source-position').length};
  });
  rows.push({zone:zone.name,coverage:result.referenceCoverage,resources:resources.length,searchAreas:resources.reduce((sum,r)=>sum+r.searchAreas,0),sourcePositions:resources.reduce((sum,r)=>sum+r.sourcePositions,0),missingResourcePositions:resources.filter(r=>!r.searchAreas&&!r.sourcePositions).map(r=>r.name)});
 }
 report.gatheringCoverage.professions[profession]={
  mappedZones:rows.filter(r=>r.searchAreas+r.sourcePositions>0).length,
  searchAreas:rows.reduce((sum,r)=>sum+r.searchAreas,0),
  sourcePositions:rows.reduce((sum,r)=>sum+r.sourcePositions,0),
  listedWithoutPositions:rows.filter(r=>r.resources>0&&!r.searchAreas&&!r.sourcePositions).length,
  unknownZones:rows.filter(r=>r.coverage==='unknown').length,
  rows
 };
}

await mkdir('imports',{recursive:true});await writeFile('imports/atlas-coverage-v2.8.json',JSON.stringify(report,null,2)+'\n');console.log('Saved imports/atlas-coverage-v2.8.json (no API keys or raw provider responses).');
