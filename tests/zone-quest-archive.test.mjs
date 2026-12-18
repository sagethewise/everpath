import test from 'node:test';
import assert from 'node:assert/strict';
import {createZoneQuestArchive,createZoneRepository,createZoneQuestService,createZoneNpcService} from '../scripts/zone-npcs.mjs';
const zone='Darkshore', env={FOREVERDB_API_KEY:'test-key'};
const contact={id:100,type:'npc',name:'Quest giver',zone,location:{zone,x:12,y:34}};
const archived={records:[{id:1,name:'Old name'},{id:2,name:'Archive only',starts:[contact]}],oldestFetchedAt:'2026-12-17T00:00:00Z',newestFetchedAt:'2026-12-18T00:00:00Z',truncated:false};
const archive=async()=>archived;
test('regional quest archive complements rather than replaces live catalog',async()=>{
 let calls=0;
 const repository=createZoneRepository({env,archive,fetchImpl:async()=>{calls++;return Response.json({data:[{id:1,name:'Live name'},{id:3,name:'Live only'}]})}});
 const result=await createZoneQuestService({repository})(zone);
 assert.deepEqual(result.quests.map(q=>[q.id,q.name]),[[1,'Live name'],[3,'Live only'],[2,'Archive only']]);
 assert.equal(result.archive.added,1);assert.equal(result.partial,true);assert.equal(result.status,'live-with-archive');assert.equal(calls,1);
});
test('archive-only regional response remains partial during outage or missing API key',async()=>{
 for(const credentials of [env,{}]){
  const repository=createZoneRepository({env:credentials,archive,fetchImpl:async()=>{throw Error('upstream unavailable')}});
  const result=await createZoneQuestService({repository})(zone);
  assert.equal(result.quests.length,2);assert.equal(result.partial,true);assert.equal(result.status,'saved-archive');
 }
});
test('archive contacts are available to NPC service during outage',async()=>{
 const repository=createZoneRepository({env,archive,fetchImpl:async()=>{throw Error('upstream unavailable')}});
 const result=await createZoneNpcService({env,repository})(zone);
 assert.equal(result.partial,true);assert.ok(result.records.some(n=>n.id===100&&n.quests.some(q=>q.id===2)));
});
test('archive absence does not prevent live regional queries',async()=>{
 const repository=createZoneRepository({env,archive:async()=>null,fetchImpl:async()=>Response.json({data:[{id:3,name:'Live only'}]})});
 const result=await createZoneQuestService({repository})(zone);assert.equal(result.quests.length,1);assert.equal(result.partial,false);assert.equal(result.archive,null);
});
test('archive reader enforces partial contract and sends exact zone',async()=>{
 const read=createZoneQuestArchive({env:{SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-secret'},send:async(u,init)=>{assert.equal(u.pathname,'/rest/v1/rpc/everpath_zone_quest_archive');assert.deepEqual(JSON.parse(init.body),{p_zone:zone});return Response.json({...archived,complete:false})}});
 assert.equal((await read(zone)).records.length,2);assert.equal(await read(''),null);
});
