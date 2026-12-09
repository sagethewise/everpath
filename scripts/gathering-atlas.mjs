import {foreverFetch} from './forever-budget.mjs';
/** Everpath Gathering Atlas – local dev only; ForeverDB key never leaves server. */
const ALLOWED=new Set(['herbalism','mining','skinning','fishing']);

import {normalizeGathering} from './gathering-normalize.mjs';
import reference from '../src/data/gathering-reference.json' with {type:'json'};
import miningReference from '../src/data/gathering-mining-reference.json' with {type:'json'};
import skinningReference from '../src/data/gathering-skinning-reference.json' with {type:'json'};
import fishingReference from '../src/data/gathering-fishing-reference.json' with {type:'json'};
const references={herbalism:reference,mining:miningReference,skinning:skinningReference,fishing:fishingReference};
export {normalizeGathering};
const savedGathering=(slug,zone,mapId,reason='not-configured')=>{
 const raw=references[slug];
 const zoneReference=raw.data.zones.find(z=>String(z.name).toLowerCase().replace(/[^a-z0-9]/g,'')===String(zone).toLowerCase().replace(/[^a-z0-9]/g,''));
 return {...normalizeGathering(raw,slug,zone,mapId),referenceCoverage:zoneReference?.coverage??'unknown',liveAvailable:false,fallbackReason:reason,recordedAt:raw.recordedAt,fetchedAt:new Date(raw.recordedAt).toISOString()};
};
/** Merge only matching zone resources. Reference search areas are not live spawn positions. */
export function mergeGatheringReference(live,saved){
 if(!saved.resources.length)return {...live,referenceCoverage:saved.referenceCoverage};
 if(!live.resources.length&&!live.zones.length)return {...saved,liveAvailable:true,fallbackReason:'no-zone-resources'};
 const normalizedName=v=>String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const byName=new Map(live.resources.map(r=>[normalizedName(r.name),r]));
 for(const fallback of saved.resources){
  const current=byName.get(normalizedName(fallback.name));
  if(!current){byName.set(normalizedName(fallback.name),fallback);continue;}
  // Exact source positions always win; suggested points only fill missing coordinates.
  const zone=live.scope.zone;
  const positioned=current.positions?.some(p=>!zone||normalizedName(p.zone)===normalizedName(zone));
  if(!positioned&&fallback.positions?.length)current.positions=[...(current.positions??[]),...fallback.positions];
  if(current.skill==null&&fallback.skill!=null){current.skill=fallback.skill;current.skillScope=fallback.skillScope;current.skillReference=true;}
  if(current.id==null&&fallback.id!=null)current.id=fallback.id;
 }
 const resources=[...byName.values()];
 const zones=live.zones.map(z=>{const ref=saved.zones.find(s=>normalizedName(s.name)===normalizedName(z.name));return ref?{...z,minSkill:z.minSkill??ref.minSkill,noEscapeSkill:z.noEscapeSkill??ref.noEscapeSkill,observedSpots:z.observedSpots??ref.observedSpots,loot:z.loot?.length?z.loot:ref.loot,pools:z.pools?.length?z.pools:ref.pools}:z});
 for(const z of saved.zones)if(!zones.some(v=>normalizedName(v.name)===normalizedName(z.name)))zones.push(z);
 return {...live,status:'live-with-reference',referenceCoverage:saved.referenceCoverage,referenceRecordedAt:saved.recordedAt,resources,zones,ranges:live.ranges?.length?live.ranges:saved.ranges,diagnostic:{...live.diagnostic,matchedResources:resources.length}};
}
export function createGatheringService({env=process.env,fetchImpl=foreverFetch,now=Date.now}={}){
 const cache=new Map();
 return async function getGathering(slug,zone='',mapId=null,providerOnly=false){
  if(!ALLOWED.has(slug))throw Error('Unsupported gathering profession');
  if(typeof zone!=='string'||zone.length>90||/[<>]/.test(zone))throw Error('Invalid zone');
  if(mapId!==null&&(!Number.isSafeInteger(mapId)||mapId<1))throw Error('Invalid map ID');
  const token=env.FOREVERDB_API_KEY;
  if(!token){if(providerOnly)throw Error('FOREVERDB_API_KEY is missing');return savedGathering(slug,zone,mapId)}
  const key=slug+':'+zone.toLowerCase()+':'+(mapId??'')+':'+providerOnly;
  const prior=cache.get(key);if(prior&&now()-prior.at<60000)return prior.data;
  try{
   const url=new URL('https://api.foreverdb.net/api/v1/gathering/'+slug);
   if(zone)url.searchParams.set('zone',String(mapId??zone));
   const r=await fetchImpl(url.href,{headers:{'X-API-Key':token,Accept:'application/json','User-Agent':'Everpath/2.12 (companion)'},signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error(r.status===429?'ForeverDB request limit reached':`ForeverDB HTTP ${r.status}`);
   const json=await r.json();
   if(env.FOREVERDB_DEVELOPER_ID&&json?.meta?.client&&json.meta.client!==env.FOREVERDB_DEVELOPER_ID)throw Error('ForeverDB developer ID mismatch');
   let live=normalizeGathering(json,slug,zone,mapId);
   if(zone&&mapId!=null&&!live.diagnostic.zoneFound&&!live.resources.length){url.searchParams.set('zone',zone);const alternate=await fetchImpl(url.href,{headers:{'X-API-Key':token,Accept:'application/json'},signal:AbortSignal.timeout(15000)});if(alternate.ok){const response=await alternate.json();if(env.FOREVERDB_DEVELOPER_ID&&response?.meta?.client&&response.meta.client!==env.FOREVERDB_DEVELOPER_ID)throw Error('ForeverDB developer ID mismatch');const parsed=normalizeGathering(response,slug,zone,mapId);if(parsed.resources.length||parsed.diagnostic.zoneFound)live=parsed}}
   const liveDiagnostic={...live.diagnostic,withPositions:live.resources.filter(r=>r.positions?.length).length};const data={...(providerOnly?live:mergeGatheringReference(live,savedGathering(slug,zone,mapId,'no-zone-resources'))),liveAvailable:true,liveDiagnostic};
   cache.set(key,{at:now(),data});return data;
  }catch(error){
   if(providerOnly||error instanceof Error&&error.message==='ForeverDB developer ID mismatch')throw error;
   const data={...savedGathering(slug,zone,mapId,'live-unavailable'),sourceDiagnostic:{providerStatus:Number(/HTTP (\d{3})/.exec(String(error.message))?.[1])||null}};cache.set(key,{at:now(),data});return data;
  }
 };
}

export function gatheringAtlasPlugin(){return {name:'everpath-gathering-atlas',apply:'serve',configureServer(server){if(typeof process.loadEnvFile==='function')try{process.loadEnvFile('.env')}catch{}const get=createGatheringService({env:{...process.env}});server.middlewares.use('/__everpath/gathering',async(req,res)=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','private, no-store');if(req.method!=='POST'){res.statusCode=405;res.end(JSON.stringify({error:'POST only'}));return;}const host=String(req.headers.host||''),origin=String(req.headers.origin||'');let trusted=false;try{const u=new URL(origin);trusted=/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)&&u.protocol==='http:'&&u.host===host}catch{}if(!trusted){res.statusCode=403;res.end(JSON.stringify({error:'Local origin required'}));return;}if(!String(req.headers['content-type']||'').startsWith('application/json')){res.statusCode=415;res.end(JSON.stringify({error:'JSON only'}));return;}try{let body='';for await(const chunk of req){body+=String(chunk);if(body.length>300)throw Error('Request too large');}const args=JSON.parse(body);const data=await get(args.profession,args.zone??'',args.mapId??null);res.end(JSON.stringify(data));}catch(e){const msg=e instanceof Error?e.message:'Request failed';res.statusCode=/^(Unsupported|Invalid|Request too large)/.test(msg)?400:502;res.end(JSON.stringify({error:msg}));}});}};}
