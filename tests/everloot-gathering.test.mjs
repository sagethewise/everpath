import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeEverlootHits,createEverlootGatheringService} from '../scripts/everloot-gathering.mjs';
const hit=(name,kind,gameId)=>({name,kind,gameId,gameVersion:'Forever',licence:'CC BY-SA 4.0'});
const response=hits=>({answer:{hits},sourceUrl:'https://everloot.app/api/tools/get_by_name',credit:'Everloot'});
test('match exact identity rather than partial names or unrelated kinds',()=>{
 const r=normalizeEverlootHits(response([hit('Wild Buck','npc',3816),hit('Wild Buck','object',3816),hit('Wild Buckling','npc',9),hit('Wild Buck','npc',8)]),{profession:'skinning',name:'Wild Buck',gameId:3816});
 assert.equal(r.length,1);assert.equal(r[0].gameId,3816);assert.equal(r[0].publicationStatus,'review-required');
});
test('all four professions stage only matching kinds',async()=>{
 for(const [profession,name,kind] of [['skinning','Wild Buck','npc'],['fishing','School','object'],['mining','Copper Vein','object'],['herbalism','Peacebloom','object']]){
  const stage=createEverlootGatheringService({lookup:async(tool)=>tool==='npc_page'?{answer:{page:{npcId:1,pins:[{x:20,y:30}]}}}:response([hit(name,kind,1)])});
  const r=await stage({profession,name});assert.equal(r.status,'candidate');assert.deepEqual(r.positions,[]);
 }
});
test('ambiguous and missing records do not fabricate coordinates',async()=>{
 for(const hits of [[],[hit('Copper Vein','object',1),hit('Copper Vein','object',2)]]){
  const stage=createEverlootGatheringService({lookup:async()=>response(hits)});
  const r=await stage({profession:'mining',name:'Copper Vein'});assert.equal(r.status,hits.length?'ambiguous':'not-found');assert.deepEqual(r.positions,[]);
 }
});
