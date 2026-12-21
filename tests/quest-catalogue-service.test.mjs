import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createQuestCatalogueService} from '../scripts/quest-catalogue-service.mjs';
test('catalogue reads canonical archive, trims search and passes cursor',async()=>{
 const calls=[];const page={source:'supabase-archive',rows:[{id:8922}],nextAfter:8922};
 const service=createQuestCatalogueService({rpc:async(...args)=>(calls.push(args),page)});
 assert.deepEqual(await service.page({after:100,limit:1,search:'  Ashenvale  '}),page);
 assert.deepEqual(calls,[['everpath_quest_catalogue_page',{p_after:100,p_limit:1,p_search:'Ashenvale'}]]);
});
test('rejects invalid queries before RPC and rejects mismatched quest details',async()=>{
 let called=0;const service=createQuestCatalogueService({rpc:async()=>{called++;return {source:'supabase-archive',quest:{id:3,chain:{previous:[],next:[]}}}}});
 await assert.rejects(service.page({limit:101}),/Invalid/);
 await assert.rejects(service.detail({id:-1}),/Invalid/);
 assert.equal(called,0);
 await assert.rejects(service.detail({id:2}),/unavailable/);
});
test('preserves canonical links and distinguishes missing record',async()=>{
 const result={source:'supabase-archive',quest:{id:8922,chain:{previous:[{id:1,relation:'One of these first'}],next:[]}}};
 const service=createQuestCatalogueService({rpc:async()=>result});
 assert.deepEqual(await service.detail({id:8922}),result);
 const missing=createQuestCatalogueService({rpc:async()=>({source:'supabase-archive',quest:null})});
 assert.equal((await missing.detail({id:8922})).quest,null);
});
test('faction archive is paginated server-side, with invalid factions rejected',async()=>{
 const calls=[];const page={source:'supabase-archive',rows:[{id:50,side:'Both'}],nextAfter:50};
 const s=createQuestCatalogueService({rpc:async(...args)=>(calls.push(args),page)});
 await s.page({after:10,limit:1,search:'  test  ',faction:'horde'});
 assert.deepEqual(calls,[['everpath_quest_catalogue_faction_page',{p_after:10,p_limit:1,p_search:'test',p_faction:'horde'}]]);
 await assert.rejects(s.page({faction:'unknown'}),/Invalid faction/);
 assert.equal(calls.length,1);
});
