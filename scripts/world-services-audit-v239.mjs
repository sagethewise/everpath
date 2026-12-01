#!/usr/bin/env node
/** Everpath World Services Coverage Audit v2.3.9. Server-only, read-only external API. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(process.argv.find((v,i)=>i>1&&!v.startsWith('--'))||process.cwd());
const offline=process.argv.includes('--offline');
const isObject=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const array=x=>Array.isArray(x)?x:[];
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x??{},k);
export function loadEnv(file,env=process.env){if(!fs.existsSync(file))return env;for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){const m=line.match(/^\s*(?:export\s+)?([A-Za-z_][\w]*)\s*=\s*(.*?)\s*$/);if(!m||own(env,m[1])||m[2].startsWith('#'))continue;let val=m[2];if((val.startsWith('"')&&val.endsWith('"'))||(val.startsWith("'")&&val.endsWith("'")))val=val.slice(1,-1);env[m[1]]=val;}return env;}
export function coords(v){const pos=isObject(v?.location)?v.location:v;const x=pos?.x,y=pos?.y;return typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=100&&typeof y==='number'&&Number.isFinite(y)&&y>=0&&y<=100?{x,y}:null;}
export function normalizedZone(v){return String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');}
export const SERVICE_KEYS=['repair','innkeeper','flightMaster','stableMaster','mailbox','rareSpawn'];
const PATTERNS={repair:/\brepairs?\b|\brepairer\b/i,innkeeper:/\binn\s?keeper\b/i,flightMaster:/\bflight\s?master\b/i,stableMaster:/\bstable\s?master\b/i,mailbox:/\bmail\s?box\b/i,rareSpawn:/\brare\s?(spawn|mob|npc)\b/i};
/** Candidate-only: title / explicitly named service fields. No implicit 'armorer means repair' rule. */
export function classifyVendor(v){const fields=['title','subname','vendorType','type','service','services','category','categories','tags'].flatMap(k=>Array.isArray(v?.[k])?v[k]:[v?.[k]]).filter(x=>typeof x==='string').join(' | ');return SERVICE_KEYS.filter(k=>PATTERNS[k].test(fields));}
export function questStarts(q){return [...array(q?.starts),...array(q?.start),...(isObject(q?.starts)?[q.starts]:[]),...(isObject(q?.start)?[q.start]:[])].filter(isObject);}
export function summaryCandidate(v,category){const p=coords(v);return {id:Number.isSafeInteger(v?.id)?v.id:null,name:typeof v?.name==='string'?v.name.slice(0,110):null,zone:typeof v?.zone==='string'?v.zone.slice(0,90):null,category,hasCoordinates:!!p,coordinates:p,source:typeof v?.source==='string'?v.source.slice(0,90):null,seenInForever:v?.seenInForever===true,confidence:'title_or_service_candidate_not_verified',zoneMapId:Number.isSafeInteger(v?.uiMapId)?v.uiMapId:Number.isSafeInteger(v?.location?.uiMapId)?v.location.uiMapId:null};}
function pageData(json){return array(json?.data??json);}
function numericTotal(json){return typeof json?.meta?.total==='number'&&json.meta.total>=0?json.meta.total:null;}
function safeError(e){return e?.name==='TimeoutError'?'timeout':'network_or_invalid_response';}
async function fetchPage(endpoint,key,params){const url=new URL('https://foreverdb.net'+endpoint);for(const [k,v] of Object.entries(params))url.searchParams.set(k,String(v));const res=await fetch(url,{headers:{'X-API-Key':key,'Accept':'application/json','User-Agent':'Everpath-World-Services-Audit/2.3.9'},signal:AbortSignal.timeout(16000),redirect:'error'});if(!res.ok){await res.body?.cancel();return {ok:false,status:res.status};}const length=Number(res.headers.get('content-length')||0);if(length>3_000_000){await res.body?.cancel();return {ok:false,status:res.status,error:'response_too_large'};}const raw=await res.text();if(raw.length>3_000_000)return {ok:false,status:res.status,error:'response_too_large'};const json=JSON.parse(raw);return {ok:true,status:res.status,data:pageData(json),total:numericTotal(json),hasMetaNext:Boolean(json?.meta?.next),build:typeof json?.meta?.build==='string'?json.meta.build:null};}
async function collect(endpoint,key,params,maxPages=12){const result={endpoint,params,returned:0,reportedTotal:null,pages:0,complete:false,errors:[],data:[],build:null};const limit=100;for(let i=0;i<maxPages;i++){let page;try{page=await fetchPage(endpoint,key,{...params,limit,offset:i*limit});}catch(e){result.errors.push(safeError(e));break;}result.pages++;if(!page.ok){result.errors.push(`HTTP_${page.status??'unknown'}${page.error?`_${page.error}`:''}`);break;}result.reportedTotal=page.total??result.reportedTotal;result.build=page.build??result.build;result.data.push(...page.data);result.returned+=page.data.length;if(page.data.length<limit||(result.reportedTotal!==null&&result.returned>=result.reportedTotal)){result.complete=true;break;}if(i<maxPages-1)await new Promise(resolve=>setTimeout(resolve,220));}return result;}
function safeRequestState(v){return {path:v.endpoint,filters:v.params,pages:v.pages,reportedTotal:v.reportedTotal,returned:v.returned,complete:v.complete,errors:v.errors,build:v.build};}
function starterType(s) {
  const raw = [s?.type, s?.entityType, s?.kind, s?.starterType]
    .filter(v => typeof v === 'string')
    .map(v => v.trim().toLowerCase());

  if (raw.some(v => ['npc','creature'].includes(v))) return 'npc';
  if (raw.some(v => ['object','gameobject','game_object'].includes(v))) return 'object';
  if (raw.some(v => ['item'].includes(v))) return 'item';
  return 'unknown';
}

function starterCandidate(s, q, zone) {
  const p = coords(s);
  const id = Number.isSafeInteger(s?.id) ? s.id : null;
  const name = typeof s?.name === 'string' ? s.name.slice(0,110) : null;
  const type = starterType(s);

  const mapId = Number.isSafeInteger(s?.uiMapId)
    ? s.uiMapId
    : Number.isSafeInteger(s?.location?.uiMapId)
      ? s.location.uiMapId
      : null;

  return {
    questId: Number.isSafeInteger(q?.id) ? q.id : null,
    questName: typeof q?.name === 'string' ? q.name.slice(0,110) : null,
    starterId: id,
    starterName: name,
    starterType: type,
    zone,
    coordinates: p,
    zoneMapId: mapId,
    source: typeof s?.source === 'string' ? s.source.slice(0,100) : null,
    seenInForever: typeof s?.seenInForever === 'boolean'
      ? s.seenInForever : null,
    coordinateStatus: p ? 'raw_unverified' : 'missing',
    serviceVerified: false,
    rawFieldNames: Object.keys(s).slice(0,40),
    rawTypeValues: [s?.type,s?.entityType,s?.kind,s?.starterType]
      .filter(v => typeof v === 'string')
      .map(v => v.slice(0,60))
  };
}

export function analyze(vendors, quests, zone) {
  const norm = normalizedZone(zone);
  const inZone = vendors.filter(v => normalizedZone(v?.zone) === norm);

  const services = Object.fromEntries(
    SERVICE_KEYS.map(k => [k,{
      titleCandidates:0,withCoordinates:0,seenInForever:0,samples:[]
    }])
  );

  for (const v of inZone) {
    for (const k of classifyVendor(v)) {
      const c = services[k];
      c.titleCandidates++;
      if (coords(v)) c.withCoordinates++;
      if (v.seenInForever === true) c.seenInForever++;
      if (c.samples.length < 8) c.samples.push(summaryCandidate(v,k));
    }
  }

  const candidates = [];
  const questIdsWithoutStarts = [];

  for (const q of quests) {
    const starts = questStarts(q);

    if (!starts.length) {
      questIdsWithoutStarts.push(q?.id ?? null);
    }

    for (const s of starts) {
      candidates.push(starterCandidate(s,q,zone));
    }
  }

  const typeCounts = {npc:0,object:0,item:0,unknown:0};
  let withCoordinates = 0;

  const grouped = new Map();

  for (const c of candidates) {
    typeCounts[c.starterType]++;
    if (c.coordinates) withCoordinates++;

    const position = c.coordinates
      ? `${c.coordinates.x}:${c.coordinates.y}` : 'no_position';

    const key = c.starterId !== null
      ? `${c.starterType}:id:${c.starterId}:${position}`
      : `${c.starterType}:name:${c.starterName ?? 'unknown'}:${position}`;

    if (!grouped.has(key)) {
      grouped.set(key,{
        starterId:c.starterId,
        starterName:c.starterName,
        starterType:c.starterType,
        coordinates:c.coordinates,
        zoneMapId:c.zoneMapId,
        questIds:[],
        verificationStatus:'candidate_not_verified'
      });
    }

    const entry = grouped.get(key);
    if (c.questId !== null && !entry.questIds.includes(c.questId)) {
      entry.questIds.push(c.questId);
    }
  }

  const groups = [...grouped.values()];

  return {
    zone,
    vendors:inZone.length,
    vendorsWithCoordinates:inZone.filter(v => !!coords(v)).length,
    seenInForever:inZone.filter(v => v?.seenInForever === true).length,
    services,
    quests:quests.length,
    questStartReferences:candidates.length,
    questStartCoordinates:withCoordinates,
    questStartSamples:candidates.slice(0,6),
    questIdsWithoutStarts,
    starterTypes:typeCounts,
    groupedStarterCount:groups.length,
    groupedStarters:groups,
    questStarterCandidates:candidates,
    notes:[
      'Starter type uses explicit type fields only.',
      'Unknown type does not imply NPC.',
      'Source text is not converted to seenInForever.',
      'Groups are provisional, not verified NPC identities.',
      'Coordinates are not calibrated to the WebP map.'
    ]
  };
}
export async function run(){if(!fs.existsSync(path.join(root,'package.json'))){throw Error('Everpath project root missing package.json');}loadEnv(path.join(root,'.env'));const key=process.env.FOREVERDB_API_KEY;const report={schemaVersion:1,tool:'Everpath World Services Coverage Audit v2.3.9',createdAt:new Date().toISOString(),mode:offline?'offline':'api',zones:['Teldrassil','Durotar','The Barrens'],dataPolicy:{classification:'Candidate inferred from vendor title/service fields only; not proof NPC provides the service',coordinates:'Raw API percentage coordinates, not calibrated to the local WebP map',forever:'seenInForever true only when explicitly reported',source:'ForeverDB.net',creditUrl:'https://foreverdb.net'},requests:[],coverage:{},serviceApiAvailability:{repair:'no_dedicated_documented_endpoint',innkeeper:'no_dedicated_documented_endpoint',flightMaster:'no_dedicated_documented_endpoint',stableMaster:'no_dedicated_documented_endpoint',mailbox:'no_dedicated_documented_endpoint',rareSpawn:'no_dedicated_documented_endpoint'},notes:[]};if(offline){for(const z of report.zones)report.coverage[z]=analyze([],[],z);report.notes.push('Offline run uses empty fixtures; totals are NOT real API coverage.');}else{if(!key)throw Error('FOREVERDB_API_KEY missing in project .env');const vendors=await collect('/api/v1/vendors',key,{},12);report.requests.push(safeRequestState(vendors));report.notes.push(vendors.complete?'Vendor pages complete by reported total / short page.':'Vendor results incomplete: totals are lower bounds and must not be used as full coverage.');for(const z of report.zones){const quests=await collect('/api/v1/quests',key,{zone:z},4);report.requests.push(safeRequestState(quests));report.coverage[z]=analyze(vendors.data,quests.data,z);if(!quests.complete)report.notes.push(`Quest data for ${z} incomplete; quest counts are lower bounds.`);if(vendors.data.length===0)report.notes.push(`No vendor data retrieved for ${z}; service absence cannot be inferred.`);console.log(`${z}: ${report.coverage[z].vendors} vendor records; ${report.coverage[z].quests} quest records (sampled).`);}}
report.notes.push('Service categorization is conservative; armorer / weapon merchant is NOT automatically classified as repair.');report.notes.push('Quest starts indicate quest giver references only, not location accuracy or in-game availability.');report.notes.push('No Blizzard Classic request necessary: Blizzard API lacks confirmed service/rare spawn map coordinates.');const dest=path.join(root,'imports','staging','api-readiness','world-services-coverage-v239.json');fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n');console.log(`Report: ${dest}`);console.log('No keys, tokens, full API bodies or request headers saved.');return report;}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){run().catch(e=>{console.error(`Audit failed: ${e.message}`);process.exitCode=1;});}
