import test from 'node:test';
import assert from 'node:assert/strict';
import {createAtlasDatabaseServices,createAddonEvidenceReader} from '../scripts/atlas-database-services.mjs';
import {createDatabaseFirstService} from '../scripts/database-first.mjs';
const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-secret'};
const available={status:'available',count:3,observed:2,needsReview:1,complete:true,reviewed:true,response:{unsafe:true},payload:{private:true}};
test('all six families read database first and preserve existing partial catalogue fallback',async()=>{
 const order=[],routes=Object.fromEntries(['npcs','quests','quest','vendor','trainers','trainer','gathering','travel'].map(name=>[name,async()=>{order.push(name);return {records:[],partial:true}}]));
 const db=createAtlasDatabaseServices({routes,env,send:async(url,init)=>{assert.equal(url.pathname,'/rest/v1/rpc/everpath_addon_service_evidence');assert.equal(init.redirect,'error');const b=JSON.parse(init.body);order.push(b.p_service);return Response.json(available)}});
 for(const [name,kind] of Object.entries({npcs:'npc',quests:'quest',quest:'quest',vendor:'vendor',trainers:'trainer',trainer:'trainer',gathering:'gathering',travel:'travel'})){
  order.length=0;const result=await db[name]({});assert.deepEqual(order,[kind,name]);assert.equal(result.partial,true);assert.equal(result.databaseEvidence.count,3);assert.equal(result.databaseEvidence.complete,false);assert.equal(result.databaseEvidence.reviewed,false);assert.doesNotMatch(JSON.stringify(result),/unsafe|private|test-secret/);
 }
});
test('database failures and invalid observations preserve source fallback',async()=>{
 for(const send of [async()=>new Response('',{status:503}),async()=>Response.json({...available,count:99}),async()=>{throw Error('timeout')}]){
  const db=createAtlasDatabaseServices({routes:{npcs:async()=>({records:[{id:7}]})},env,send});
  assert.deepEqual(await db.npcs({zone:'Darkshore'}),{records:[{id:7}]});
 }
});
test('database query sends only supported scope fields, never arbitrary input',async()=>{
 const read=createAddonEvidenceReader({env,send:async(url,init)=>{assert.deepEqual(JSON.parse(init.body),{p_service:'vendor',p_zone:'Darkshore',p_id:7,p_profession:null});return Response.json(available)}});
 assert.equal((await read('vendor',{id:7,zone:'Darkshore',secret:'ignored'})).count,3);
 assert.equal(await read('vendor',{id:-1}),null);
 assert.equal(await read('unknown',{}),null);
});
test('reviewed complete data can bypass fallback, partial data cannot',async()=>{
 let calls=0;
 const service=createDatabaseFirstService({read:async()=>({status:'available',complete:true,reviewed:true,response:{records:[1]}}),fallback:async()=>{calls++;return {records:[]}}});
 assert.deepEqual(await service({}),{records:[1]});assert.equal(calls,0);
 const partial=createDatabaseFirstService({read:async()=>({status:'available',complete:false,reviewed:true}),fallback:async()=>{calls++;return {records:[]}}});
 assert.deepEqual((await partial({})).records,[]);assert.equal(calls,1);
});

const npcRow={id:7,name:'Observed NPC',zone:'Darkshore',vendor:true,trainer:false,observations:2,lastObserved:1700000000};
const npcSend=async url=>Response.json(url.pathname.endsWith('/everpath_observed_npcs')?[npcRow,{...npcRow,id:8,name:'New NPC'}]:available);
test('hybrid NPC catalogue preserves provider-only NPCs and provider coordinates',async()=>{
 const db=createAtlasDatabaseServices({env,send:npcSend,routes:{npcs:async()=>({records:[{id:7,name:'Provider NPC',zone:'Darkshore',roles:['Quest giver'],coordinates:{x:12,y:34},quests:[],source:'ForeverDB'},{id:9,name:'Provider only',zone:'Darkshore',roles:[],quests:[]}],partial:false})}});
 const result=await db.npcs({zone:'Darkshore'});
 assert.deepEqual(result.records.map(r=>r.id).sort(),[7,8,9]);
 const shared=result.records.find(r=>r.id===7);
 assert.deepEqual(shared.coordinates,{x:12,y:34});
 assert.ok(shared.roles.includes('Vendor'));assert.ok(shared.roles.includes('Quest giver'));
 assert.equal(result.records.find(r=>r.id===8).coordinates,null);
 assert.equal(result.coverage.addonAdded,1);assert.equal(result.partial,true);
});
test('NPC outage returns explicitly partial observations, never hides invalid requests',async()=>{
 const db=createAtlasDatabaseServices({env,send:npcSend,routes:{npcs:async()=>{throw Error('upstream unavailable')}}});
 const result=await db.npcs({zone:'Darkshore'});
 assert.equal(result.records.length,2);assert.equal(result.partial,true);assert.equal(result.sourceStatus.foreverdb,'unavailable');
 const invalid=createAtlasDatabaseServices({env,send:npcSend,routes:{npcs:async()=>{throw Error('Invalid zone')}}});
 await assert.rejects(invalid.npcs({zone:'Darkshore'}),/Invalid zone/);
});
