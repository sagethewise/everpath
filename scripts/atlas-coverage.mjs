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
await mkdir('imports',{recursive:true});await writeFile('imports/atlas-coverage-v2.8.json',JSON.stringify(report,null,2)+'\n');console.log('Saved imports/atlas-coverage-v2.8.json (no API keys or raw provider responses).');
