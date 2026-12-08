import {foreverFetch} from './forever-budget.mjs';
#!/usr/bin/env node
/** Everpath v2.3.13 — read-only, privacy-preserving API capability audit. */
import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd();
const live=process.argv.includes('--live');
const dump=process.argv.includes('--print');
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function loadEnv(){const f=path.join(root,'.env');if(!fs.existsSync(f))return;for(const line of fs.readFileSync(f,'utf8').split(/\r?\n/)){const m=line.match(/^\s*(FOREVERDB_API_KEY)\s*=\s*(.*?)\s*$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^['"]|['"]$/g,'');}}
function shape(v,depth=0){if(Array.isArray(v))return {kind:'array',length:v.length,firstElement:depth<2&&v.length?shape(v[0],depth+1):null};if(isObj(v))return {kind:'object',fields:Object.keys(v).slice(0,90).sort(),children:depth<2?Object.fromEntries(Object.entries(v).filter(([k,val])=>isObj(val)||Array.isArray(val)).slice(0,16).map(([k,val])=>[k,shape(val,depth+1)])):undefined};return {kind:v===null?'null':typeof v};}
const probes=[
 {id:'meta',endpoint:'/api/v1/meta'},
 {id:'zones',endpoint:'/api/v1/zones',params:{limit:5}},
 {id:'gathering-herbalism',endpoint:'/api/v1/gathering/herbalism'},
 {id:'gathering-mining',endpoint:'/api/v1/gathering/mining'},
 {id:'gathering-skinning',endpoint:'/api/v1/gathering/skinning',params:{zone:'The Barrens'}},
 {id:'gathering-fishing',endpoint:'/api/v1/gathering/fishing'},
 {id:'quest-detail-456',endpoint:'/api/v1/quests/456'},
 {id:'quest-detail-784',endpoint:'/api/v1/quests/784'},
 {id:'vendor-detail-6736',endpoint:'/api/v1/vendors/6736'}
];
const existing=[
 {name:'Gathering Atlas server adapter',file:'scripts/gathering-atlas.mjs',issues:['Generic array discovery may flatten zone-to-resource relationships','Resource/zone normalization limits 350/250 records','Normalized response does not retain typed profession-specific details','API key stays on server; Vite endpoint only for local development']},
 {name:'Quest starter normalization',file:'scripts/world-services-audit-v239.mjs',issues:['Uses quest starts but not ends or chain','Group keys omit zoneMapId','Explicit seenInForever is null on observed starter records; source text separate','Raw percentages need map image calibration']},
 {name:'Map components',file:'src/components/ZoneDetailMap.tsx',issues:['Inspect current map registration and pin calibration before replacing assets']},
 {name:'Local server recipe adapter',file:'scripts/foreverdb-live.mjs',issues:['Recipe sources are reduced to limited fields','Review costs, faction requirements and availability details for loss']}
];
async function request(p,key){const u=new URL('https://api.foreverdb.net'+p.endpoint);for(const [k,v] of Object.entries(p.params||{}))u.searchParams.set(k,String(v));try{const r=await foreverFetch(u,{headers:{'X-API-Key':key,Accept:'application/json','User-Agent':'Everpath-Coverage-Audit/2.3.13'},redirect:'error',signal:AbortSignal.timeout(16000)});if(!r.ok){await r.body?.cancel();return {id:p.id,status:`HTTP_${r.status}`,retryAfter:r.status===429?r.headers.get('retry-after'):undefined};}const len=Number(r.headers.get('content-length')||0);if(len>4000000){await r.body?.cancel();return {id:p.id,status:'oversized'};}const raw=await r.text();if(raw.length>4000000)return {id:p.id,status:'oversized'};const v=JSON.parse(raw);return {id:p.id,status:'ok',build:typeof v?.meta?.build==='string'?v.meta.build:null,total:typeof v?.meta?.total==='number'?v.meta.total:null,dataShape:shape(v?.data??null),metaFields:isObj(v?.meta)?Object.keys(v.meta).sort():[]};}catch(e){return {id:p.id,status:e?.name==='TimeoutError'?'timeout':'network_or_invalid_response'};}}
if(!fs.existsSync(path.join(root,'package.json'))){console.error('Run in the Everpath project root (package.json not found).');process.exit(2);}
const report={schemaVersion:1,tool:'Everpath External API Coverage Audit v2.3.13',createdAt:new Date().toISOString(),mode:live?'live':'offline',source:'ForeverDB.net',creditUrl:'https://foreverdb.net',documentedEndpoints:probes.map(({id,endpoint,params})=>({id,endpoint,params:params||{}})),localAdapters:existing.map(e=>({...e,exists:fs.existsSync(path.join(root,e.file))})),responses:[],policies:{readOnly:true,privateKeyIncluded:false,rawResponseStored:false,sourceTextIsNotIndependentVerification:true,spawnCountsAreNotCoordinates:true,questZoneIsNotAlwaysMarkerMap:true},notes:['Offline mode reports known adapter issues but does not measure live API fields.','Live mode reports only structural keys and array lengths, not NPC names, quest text or raw API payloads.','Live mode uses nine requests; any 429 must be respected, no automatic retry.']};
if(live){loadEnv();const key=process.env.FOREVERDB_API_KEY;if(!key){console.error('FOREVERDB_API_KEY absent; no requests made.');process.exit(3);}for(const p of probes){const r=await request(p,key);report.responses.push(r);console.log(p.id,r.status);if(r.status==='HTTP_429'||r.status==='HTTP_402')break;}}
const target=path.join(root,'imports','staging','api-readiness','external-api-coverage-v2313.json');fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n');console.log(`Saved ${target}`);if(dump)console.log(JSON.stringify(report,null,2));
