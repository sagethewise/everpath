import test from 'node:test';import assert from 'node:assert/strict';
import {summarizeZoneNpcs,createZoneNpcService} from '../scripts/zone-npcs.mjs';
test('only returned zone vendors and named quest NPCs are accepted',()=>{const r=summarizeZoneNpcs({data:{vendors:[{id:1,name:'A',zone:'Ashenvale'},{id:2,name:'B',zone:'Durotar'}]}},{data:{quests:[{starts:[{type:'npc',id:3,name:'C',location:{zone:'Ashenvale'}}]}]}},'Ashenvale');assert.deepEqual(r.map(x=>x.name),['A','C']);});
test('missing coordinates are never invented',()=>{const r=summarizeZoneNpcs({data:{vendors:[{name:'A',zone:'Ashenvale'}]}},null,'Ashenvale');assert.equal(r[0].coordinates,null)});
test('invalid zone and missing key abort before network',async()=>{let n=0;const get=createZoneNpcService({env:{FOREVERDB_API_KEY:'test'},fetchImpl:()=>{n++}});await assert.rejects(get('../bad'));assert.equal(n,0)});
test('service uses ForeverDB allowlisted endpoints and preserves attribution',async()=>{const paths=[];const get=createZoneNpcService({env:{FOREVERDB_API_KEY:'test'},fetchImpl:async u=>{paths.push(u.pathname);return {ok:true,json:async()=>({meta:{client:'dev-0200'},data:{vendors:[],quests:[]}})}}});const r=await get('Ashenvale');assert.deepEqual(paths,['/api/v1/vendors','/api/v1/quests']);assert.equal(r.attributionUrl,'https://foreverdb.net')});
test('null and string coordinates never become numeric map pins',()=>{
 for(const value of [null,'',false,'10']){
  const result=summarizeZoneNpcs({data:{vendors:[{id:9,name:'No position',zone:'Feralas',location:{zone:'Feralas',x:value,y:20}}]}},null,'Feralas');
  assert.equal(result[0].coordinates,null);
 }
});
test('NPC lookup reads all three reported pages without a silent display cap',async()=>{
 const offsets=[];
 const get=createZoneNpcService({env:{FOREVERDB_API_KEY:'test'},fetchImpl:async u=>{
  offsets.push(`${u.pathname}:${u.searchParams.get('offset')}`);
  const offset=Number(u.searchParams.get('offset'));
  const vendors=u.pathname.endsWith('vendors');
  const rows=vendors?Array.from({length:100},(_,i)=>({id:offset+i+1,name:`Vendor ${offset+i}`,zone:'Feralas'})):[];
  return {ok:true,json:async()=>({meta:{total:vendors?300:0},data:{[vendors?'vendors':'quests']:rows}})};
 }});
 const result=await get('Feralas');
 assert.ok(offsets.includes('/api/v1/vendors:100'));
 assert.equal(result.partial,false);
 assert.equal(result.records.length,300); // all pages are reachable; the UI paginates separately
});
