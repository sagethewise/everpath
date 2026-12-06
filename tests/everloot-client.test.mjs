import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createEverlootClient} from '../scripts/everloot-client.mjs';
const response=(tool,answer={hits:[]})=>new Response(JSON.stringify({tool,answer}),{headers:{'content-type':'application/json','x-everloot-licence':'CC BY-SA 4.0'}});
test('documented name lookup preserves source and review status; concurrent calls share request',async()=>{
 let calls=0;
 const get=createEverlootClient({fetchImpl:async url=>{calls++;assert.equal(new URL(url).pathname,'/api/tools/get_by_name');assert.equal(new URL(url).searchParams.get('name'),'Wild Buck');return response('get_by_name')}});
 const [a,b]=await Promise.all([get('get_by_name',{name:'Wild Buck',kind:'npc'}),get('get_by_name',{kind:'npc',name:'Wild Buck'})]);
 assert.equal(calls,1);assert.deepEqual(a,b);assert.equal(a.publicationStatus,'review-required');assert.equal(a.licence,'CC BY-SA 4.0');
});
test('hourly quota and cache expiry',async()=>{
 let time=0,calls=0;const get=createEverlootClient({now:()=>time,maxPerHour:1,fetchImpl:async()=>{calls++;return response('npc_page')}});
 await get('npc_page',{npcId:448});await get('npc_page',{npcId:448});assert.equal(calls,1);
 await assert.rejects(get('npc_page',{npcId:449}),/budget/);time=3600001;await get('npc_page',{npcId:449});assert.equal(calls,2);
});
test('429 prevents subsequent network calls',async()=>{
 let calls=0;const get=createEverlootClient({now:()=>0,fetchImpl:async()=>{calls++;return new Response('',{status:429,headers:{'retry-after':'60'}})}});
 await assert.rejects(get('npc_page',{npcId:448}),/rate limited/);await assert.rejects(get('npc_page',{npcId:449}),/budget/);assert.equal(calls,1);
});
test('unsupported tools and malformed responses fail closed',async()=>{
 const get=createEverlootClient({fetchImpl:async()=>response('wrong')});
 await assert.rejects(get('coverage'),/Unsupported/);await assert.rejects(get('npc_page',{npcId:448}),/Unexpected/);
});
