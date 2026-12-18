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

test('combined RPC uses one HTTP request per eligible addon service, preserves live fallback and validates evidence',async()=>{
 const calls=[],names=['npcs','quests','quest','vendor','trainers','trainer','gathering','travel'];
 const routes=Object.fromEntries(names.map(name=>[name,async()=>({records:[],quests:[],resources:[],items:[],live:true})]));
 const db=createAtlasDatabaseServices({env,routes,send:async(url,init)=>{
  calls.push({path:url.pathname,body:JSON.parse(init.body)});
  assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');
  return Response.json({evidence:available,records:[]});
 }});
 for(const [name,input,kind,recordKind] of [
 ['npcs',{zone:'Darkshore'},'npc','npc'],
 ['quests',{zone:'Darkshore'},'quest','quest'],
 ['quest',{id:7},'quest','quest'],
 ['vendor',{id:7,zone:'Darkshore'},'vendor','vendor'],
 ['trainers',{zone:'Darkshore'},'trainer','npc'],
 ['trainer',{id:7,zone:'Darkshore',profession:'alchemy'},'trainer','trainer'],
 ['gathering',{zone:'Darkshore',profession:'herbalism'},'gathering','gathering'],
 ['travel',{zone:'Darkshore'},'travel','travel']]){
  calls.length=0;const result=await db[name](input);
  assert.equal(calls.length,1,name);assert.equal(calls[0].path,'/rest/v1/rpc/everpath_addon_bundle');
  assert.equal(calls[0].body.p_service,kind);assert.equal(calls[0].body.p_record_kind,recordKind);
  if(name==='travel')assert.equal(calls[0].body.p_record_zone,null);
  assert.equal(result.live,true);assert.equal(result.databaseEvidence.complete,false);assert.equal(result.databaseEvidence.reviewed,false);
  assert.doesNotMatch(JSON.stringify(result),/unsafe|private|test-secret/);
 }
});
test('bundle NPC result uses the existing projection and rejects wrong-zone records',async()=>{
 const calls=[];
 const db=createAtlasDatabaseServices({env,routes:{npcs:async()=>({records:[{id:9,name:'Provider only',zone:'Darkshore',roles:[],quests:[]}]})},send:async(url)=>{
  calls.push(url.pathname);
  return Response.json({evidence:available,records:[npcRow,{...npcRow,id:8,zone:'Wrong zone'}]});
 }});
 const result=await db.npcs({zone:'Darkshore'});
 assert.equal(calls.length,1);assert.deepEqual(result.records.map(x=>x.id).sort(),[7,9]);
 assert.equal(result.records.find(x=>x.id===7).coordinates,null);
});
test('bundle outage or malformed envelope uses legacy readers and briefly suppresses bundle retries',async()=>{
 for(const broken of [()=>new Response('',{status:503}),()=>Response.json({evidence:available,records:{}}),()=>Response.json({evidence:{...available,count:999},records:[]})]){
  const paths=[];
  const db=createAtlasDatabaseServices({env,routes:{npcs:async()=>({records:[]})},send:async(url)=>{
   paths.push(url.pathname.split('/').pop());
   if(url.pathname.endsWith('/everpath_addon_bundle'))return broken();
   return Response.json(url.pathname.endsWith('/everpath_observed_npcs')?[npcRow]:available);
  }});
  assert.equal((await db.npcs({zone:'Darkshore'})).records.length,1);
  assert.equal((await db.npcs({zone:'Darkshore',offset:1})).records.length,1);
  assert.equal(paths.filter(x=>x==='everpath_addon_bundle').length,1);
  assert.equal(paths.filter(x=>x==='everpath_addon_service_evidence').length,2);
  assert.equal(paths.filter(x=>x==='everpath_observed_npcs').length,2);
 }
});
