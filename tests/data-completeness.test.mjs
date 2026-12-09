import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeObservedPosition} from '../scripts/import-eg-world.mjs';
import {egWorld,mergeNpcRecords,mergeQuestRecords,observedQuests,observedNpcs,observedVendor,findObservedFlightPath,travelData,observedGathering} from '../scripts/world-data.mjs';
import {createServerRoutes} from '../scripts/server-routes.mjs';
import {createServerHandler} from '../scripts/server-handler.mjs';
import {buildCoverage} from '../scripts/audit-data-coverage.mjs';
const response=data=>({ok:true,json:async()=>({data,meta:{total:0}})});
test('map fractions require explicit zone context, overworld instance and finite numeric coordinates',()=>{
 const maps={1429:'Elwynn Forest'};assert.deepEqual(normalizeObservedPosition({instance:0,uiMap:1429,mapX:0.125,mapY:0.345},maps),{zone:'Elwynn Forest',mapId:1429,x:12.5,y:34.5,source:'EG Link player observation',positionKind:'source-position'});
 for(const p of [{instance:389,uiMap:1429,mapX:.1,mapY:.2},{instance:0,uiMap:1414,mapX:.1,mapY:.2},{instance:0,uiMap:1429,mapX:'0.1',mapY:.2},{instance:0,uiMap:1429,mapX:null,mapY:.2},{instance:0,uiMap:1429,mapX:1.01,mapY:.2}])assert.equal(normalizeObservedPosition(p,maps),null);
});
test('source unions retain roles and quests without duplicating an NPC or overriding a primary coordinate',()=>{
 const records=mergeNpcRecords([{id:1,name:'A',zone:'Elwynn Forest',coordinates:{x:10,y:20},roles:['Vendor'],quests:[{id:8,role:'Quest giver'}],source:'ForeverDB'}],[{id:1,name:'A',zone:'Elwynn Forest',coordinates:{x:11,y:21},roles:['Trainer'],trainingSlugs:['alchemy'],isVendor:false,quests:[{id:8,role:'Quest giver'},{id:8,role:'Quest turn-in'}],source:'EG Link'},{id:1,name:'A',zone:'Westfall',roles:[],quests:[]}]);
 assert.equal(records.length,2);assert.deepEqual(records[0].coordinates,{x:10,y:20});assert.equal(records[0].quests.length,2);assert.deepEqual(records[0].trainingSlugs,['alchemy']);assert.equal(records[0].isVendor,true);assert.match(records[0].source,/ForeverDB.*EG Link/);
});
test('partial/empty or failed ForeverDB responses retain all saved quest and NPC observations',async()=>{
 for(const fail of [false,true]){const routes=createServerRoutes({env:{FOREVERDB_API_KEY:'test'},fetchImpl:async()=>{if(fail)throw Error('ForeverDB HTTP 429');return response([])}});
 const quests=await routes.get('zone-quests')({zone:'Elwynn Forest'}),npcs=await routes.get('zone-npcs')({zone:'Elwynn Forest'});assert.ok(quests.quests.length>50);assert.ok(npcs.records.length>50);assert.equal(quests.partial,true);assert.equal(new Set(npcs.records.map(n=>`${n.id}:${n.zone}`)).size,npcs.records.length);assert.equal(quests.sourceStatus.foreverdb,fail?'limited':'available');}
});
test('all-saved-zone scope exposes unpositioned NPCs and cannot lose entity IDs between zones',async()=>{
 const routes=createServerRoutes({env:{},fetchImpl:()=>{throw Error('Unexpected upstream')}});const r=await routes.get('zone-npcs')({zone:'Elwynn Forest',scope:'all'});assert.equal(r.records.length,egWorld.npcs.length);assert.ok(r.records.some(n=>!n.zone&&!n.coordinates));assert.ok(r.records.some(n=>n.zone==='Ashenvale'));
});
test('class and weapon trainer filters use observed source classifications without profession API fanout',async()=>{
 let calls=0;const routes=createServerRoutes({env:{FOREVERDB_API_KEY:'test'},fetchImpl:()=>{calls++;throw Error('Unexpected')}});
 for(const kind of ['class','weapon']){const r=await routes.get('trainers')({zone:'',training:kind,scope:'all'});assert.ok(r.records.length>0);assert.ok(r.records.every(n=>n.trainingKind===kind));}
 assert.equal(calls,0);const alchemy=observedNpcs('','alchemy');assert.ok(alchemy.length>0);assert.ok(alchemy.every(n=>n.trainingSlugs.includes('alchemy')));
});
test('vendor history pages retain standing prices and unknown costs without a 510-item display boundary',()=>{
 const v=egWorld.vendors.find(v=>v.positions.length&&v.items.some(i=>i.prices['4']===undefined));assert.ok(v);const r=observedVendor({id:v.id,zone:v.positions[0].zone,standing:'4'});assert.ok(r.items.some(i=>i.priceCopper===null));assert.ok(r.items.every(i=>i.seenInForever));assert.equal(r.sourceUrl,egWorld.source);
 const many=egWorld.vendors.reduce((a,b)=>a.items.length>b.items.length?a:b);let offset=0,total=0;do{const page=observedVendor({id:many.id,zone:many.positions[0].zone,offset});total+=page.items.length;offset=page.nextOffset}while(offset!==null);assert.equal(total,many.items.length);
});
test('quest contacts and objective observations survive merges without turning history into confirmed prerequisites',()=>{
 const q=egWorld.quests.find(q=>q.starts.length&&q.ends.length&&q.objectiveObservations.length&&q.prerequisiteEvidence);assert.ok(q);const r=mergeQuestRecords([{id:q.id,name:q.name,source:'ForeverDB',starts:q.starts.slice(0,1),ends:[]}],[q])[0];assert.ok(r.ends.length);assert.ok(r.objectiveObservations.length);assert.equal(r.prerequisiteEvidence.status,'observed-common-history-not-confirmed-requirements');assert.equal(new Set(r.starts.map(c=>`${c.type}:${c.id}:${c.mapId}`)).size,r.starts.length);
});
test('flight routing is directed, rank-specific and cannot invent an unknown standing price',()=>{
 const route=(from,to,rank=0,costs={'5':20})=>({from,to,frequentFlierRank:rank,hops:[from,to],costs,seconds:{'60':1}});const routes=[route(1,2),route(2,3),route(1,4,1)];const path=findObservedFlightPath(routes,1,3,{standing:'5'});assert.deepEqual(path.hops,[1,2,3]);assert.equal(path.totalCopper,40);assert.equal(path.minSeconds,120);assert.equal(findObservedFlightPath(routes,3,1),null);assert.equal(findObservedFlightPath(routes,1,4),null);assert.equal(findObservedFlightPath(routes,1,3).totalCopper,null);assert.equal(findObservedFlightPath(routes,1,4,{rank:1}).hops[1],4);
 assert.ok(travelData().nodes.length>0);assert.equal(travelData().transportRoutes.length,14);assert.throws(()=>travelData({from:-1}),/Invalid/);
});
test('gathering object and creature IDs never masquerade as recipe material item IDs',()=>{
 for(const profession of ['herbalism','mining','skinning','fishing'])for(const r of observedGathering(profession,'')){assert.equal(r.id,null);assert.ok(r.products.every(p=>Number.isSafeInteger(p.id)));assert.ok(r.positions.every(p=>p.positionKind==='source-position'));}
});
test('coverage is computed without upstream calls and preserves unknown totals and every map',async()=>{
 const report=await buildCoverage();assert.equal(report.zones.length,51);assert.equal(report.zones.filter(z=>z.mapAvailable).length,51);assert.equal(report.modules.find(m=>m.id==='ships').imported,7);assert.equal(report.modules.find(m=>m.id==='recipes').imported,2494);assert.equal(report.modules.find(m=>m.id==='quest-prerequisites').sourceRecords,egWorld.sourceInventory.prerequisiteQuests);assert.ok(report.modules.every(m=>m.mapped<=m.imported));assert.equal(report.quality.duplicateNpcKeys,0);
 for(const z of report.zones)assert.equal(z.modules.npcs.imported,observedNpcs(z.zone).length);
});
test('new production routes are same-origin and work with saved observations without keys',async()=>{
 const origin='https://everpath.example',service=createServerHandler({env:{},logger:{error(){}}});const req=(name,body={})=>new Request(`${origin}/__everpath/${name}`,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 for(const [name,body]of [['coverage',{}],['travel',{}],['hunter-pets',{}],['observed-trainer',{id:egWorld.trainers[0].id}],['zone-quests',{zone:'Elwynn Forest'}]]){const r=await service(req(name,body));assert.equal(r.status,200,name);assert.doesNotMatch(await r.text(),/X-API-Key|private-secret/)}
 assert.equal((await service(new Request(`${origin}/__everpath/coverage`,{method:'POST',body:'{}',headers:{'Content-Type':'application/json'}}))).status,403);
});
test('quest faction codes are explicit; observer faction never becomes an availability restriction',async()=>{
 const {questSide}=await import('../scripts/atlas-fields.mjs');assert.equal(questSide('a'),'Alliance');assert.equal(questSide('h'),'Horde');assert.ok(egWorld.quests.every(q=>q.side===''));
});
test('an explicitly selected EG inventory never silently queries another provider',async()=>{
 let calls=0;const routes=createServerRoutes({env:{FOREVERDB_API_KEY:'test'},fetchImpl:()=>{calls++;throw Error('Unexpected')}});const r=await routes.get('vendor')({id:99999999,zone:'Elwynn Forest',source:'eg'});assert.equal(r.hasInventory,false);assert.equal(calls,0);
});
test('provider diagnostics whitelist codes and do not expose headers, URLs or credentials',async()=>{
 const {safeSourceDiagnostic}=await import('../scripts/data-completeness.mjs');const r=safeSourceDiagnostic(Error('ForeverDB HTTP 403 private-secret'));assert.deepEqual(r,{status:'unavailable',providerStatus:403,reason:'upstream-http'});assert.doesNotMatch(JSON.stringify(r),/private-secret/);
});
test('large complete vendor responses remain accessible beyond the old 510-line cutoff',async()=>{
 const {createVendorService}=await import('../scripts/zone-npcs.mjs');const get=createVendorService({env:{FOREVERDB_API_KEY:'test'},fetchImpl:async()=>response({id:9,name:'Large vendor',zone:'Elwynn Forest',sells:Array.from({length:650},(_,i)=>({itemId:i+1,name:`Item ${i+1}`}))})});const page=await get({id:9,zone:'Elwynn Forest',offset:510});assert.equal(page.items[0].id,511);assert.equal(page.nextOffset,540);assert.equal(page.partial,false);
});

test('verified additional world maps retain outdoor positions without admitting unrelated instances',()=>{
 const maps={2521:'Zephras Isle',2524:'Darkspear Islands'},contexts={2521:2991,2524:2997};
 assert.equal(normalizeObservedPosition({instance:2991,uiMap:2521,mapX:.3,mapY:.4},maps,contexts).zone,'Zephras Isle');
 for(const instance of [0,1,389,2997])assert.equal(normalizeObservedPosition({instance,uiMap:2521,mapX:.3,mapY:.4},maps,contexts),null);
 assert.ok(observedNpcs('Zephras Isle').length>=110);
 for(const zone of ['Shen’Dralas','Riverglades','Mount Hyjal','Zephras Isle'])assert.ok(observedQuests(zone).length>0,zone);
});
test('client-only zone definitions have unconfirmed availability and never fabricate quest contacts or pins',async()=>{
 const qs=observedQuests('Shen’Dralas'),client=qs.filter(q=>q.observed===false);
 assert.equal(qs.filter(q=>q.observed!==false).length,22);assert.equal(client.length,21);
 for(const q of client){assert.equal(q.seenInForever,false);assert.equal(q.coordinates,null);assert.equal(q.starts.length,0);assert.equal(q.ends.length,0);assert.match(q.source,/availability unconfirmed/)}
 const routes=createServerRoutes({env:{}}),r=await routes.get('quest-detail')({id:client[0].id});
 assert.equal(r.quest.knownInForever,null);assert.equal(r.quest.zone,'Shen’Dralas');
});
test('transport references retain intermediate stops, unknown factions and separate legacy availability',()=>{
 const data=travelData(),via=data.transportRoutes.find(r=>r.id==='menethil-southshore-auberdine');
 assert.deepEqual(via.stops.map(s=>s.name),['Menethil Harbor','Southshore','Auberdine']);
 assert.equal(data.transportRoutes.find(r=>r.id==='alterac-zephras').side,'unknown');
 assert.equal(data.transportRoutes.find(r=>r.id==='menethil-auberdine-legacy').availability,'legacy-unconfirmed');
 assert.equal(new Set(data.transportRoutes.map(r=>r.id)).size,14);
 for(const r of data.transportRoutes){assert.equal(r.direction,'reported-stop-order');assert.ok(r.stops.length>=2);assert.equal(r.seconds,null);assert.equal(r.fareCopper,null);assert.ok(r.stops.every(s=>!('coordinates'in s)))}
 assert.equal(data.portals.length,4);assert.ok(data.portals.every(p=>p.originKind==='mage-created'&&!('origin'in p)));
 assert.ok(data.portals.find(p=>p.id===10059));
});
test('Darkshore flight master remains reachable with recorded outgoing connections',()=>{
 const data=travelData({from:26}),master=data.nodes.find(n=>n.id===26);
 assert.equal(master.npcId,3841);assert.equal(master.zone,'Darkshore');assert.equal(master.name,'Caylais Moonfeather');assert.equal(data.routes.length,11);
});

test('incomplete hop sequences are unplannable and cannot render a negative flight-leg count',async()=>{
 const {flightRouteLegs}=await import('../src/lib/flight-routes.mjs');
 assert.equal(flightRouteLegs({from:26,to:27,hops:[]}),null);
 assert.equal(flightRouteLegs({from:26,to:27,hops:[26]}),null);
 assert.equal(flightRouteLegs({from:26,to:27,hops:[26,28]}),null);
 assert.equal(flightRouteLegs({from:26,to:27,hops:[26,27]}),1);
 assert.equal(flightRouteLegs({from:26,to:27,hops:[26,28,27]}),2);
 for(const r of travelData({from:26}).routes)assert.ok(flightRouteLegs(r)===null||flightRouteLegs(r)>0);
});

test('provider-only quest comparison excludes saved observations; combined mode keeps them',async()=>{const routes=createServerRoutes({env:{FOREVERDB_API_KEY:'test'},fetchImpl:async()=>response([])});const body={zone:'Elwynn Forest'};const provider=await routes.get('zone-quests')({...body,sourceMode:'foreverdb'});const combined=await routes.get('zone-quests')(body);assert.equal(provider.quests.length,0);assert.equal(provider.coverage.egLinkReturned,0);assert.equal(provider.partial,false);assert.ok(combined.quests.length>0)});
