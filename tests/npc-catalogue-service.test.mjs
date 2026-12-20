import test from 'node:test';import assert from 'node:assert/strict';
import {createNpcCatalogueService} from '../scripts/npc-catalogue-service.mjs';
test('contact-only NPC works with exact ID and both directions; instance coords are never world pins',async()=>{
 const svc=createNpcCatalogueService({rpc:async(fn,args)=>{assert.equal(fn,'everpath_npc_catalogue_detail');assert.deepEqual(args,{p_id:716});return {source:'supabase-archive',npc:{id:716,name:'NPC',locations:[{zone:'Zone',instance:'Dungeon',x:12,y:20}],quests:[{id:1,name:'Q',kind:'start'},{id:1,name:'Q',kind:'end'}]}}}});
 const {npc}=await svc.detail({id:716});assert.equal(npc.locations[0].x,null);assert.deepEqual(npc.quests.map(q=>q.kind),['start','end']);
 await assert.rejects(svc.detail({id:0}));
});
test('catalogue preserves contact-only roles and validates cursor',async()=>{const svc=createNpcCatalogueService({rpc:async()=>({source:'supabase-archive',rows:[{id:3,name:'NPC',roles:['quest']}],nextAfter:3})});assert.deepEqual((await svc.page({limit:1})).rows[0].roles,['quest']);await assert.rejects(svc.page({after:3}));});
