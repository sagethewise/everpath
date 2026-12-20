import test from 'node:test';
import assert from 'node:assert/strict';
import {createRecipeItemService} from './recipe-item-service.mjs';
test('exact match, normalized records and DB-only RPC',async()=>{
 const read=createRecipeItemService({rpc:async(n,p)=>{assert.equal(n,'everpath_recipe_item_sources');assert.deepEqual(p,{p_item_id:785,p_name:'Mageroyal'});return {source:'supabase-archive',item:{id:'785',name:'Mageroyal',quality:'Common',raw:'private'},sources:[{kind:'addon',name:'Mageroyal',zone:'Darkshore',evidence:'loot_window_context',profession:'herbalism'},{kind:'vendor',name:'Seller',zone:'Stormwind',evidence:'vendor_listing',source_id:'12'},{kind:'addon',name:'Fake',zone:'X',evidence:'catch_observation'}]}}});
 const r=await read({id:785,name:'Mageroyal'});assert.deepEqual(r.item,{id:785,name:'Mageroyal',quality:'Common'});assert.equal(r.sources.length,2);assert.equal(r.sources[0].evidence,'loot_window_context');assert.equal(r.sources[1].sourceId,12);
});
test('mismatching name returns empty and cannot leak sources',async()=>{
 const read=createRecipeItemService({rpc:async()=>({source:'supabase-archive',item:{id:'785',name:'Other'},sources:[{kind:'vendor'}]})});assert.deepEqual(await read({id:785,name:'Mageroyal'}),{source:'supabase-archive',item:null,sources:[]});
});
test('invalid IDs/names never trigger remote lookup',async()=>{
 const read=createRecipeItemService({rpc:async()=>assert.fail('RPC called')});for(const q of [{id:0},{id:'785'},{id:1,name:' '},{id:100000001}])await assert.rejects(()=>read(q),/Invalid item lookup/);
});
test('absent archive is not a live fallback',async()=>{
 const read=createRecipeItemService({rpc:async()=>null});await assert.rejects(()=>read({id:785}),/archive unavailable/);
});
test('noncanonical numeric aliases cannot match items or source IDs',async()=>{
 const raw={source:'supabase-archive',item:{id:'0785',name:'Mageroyal'},sources:[]};
 const read=createRecipeItemService({rpc:async()=>raw});assert.equal((await read({id:785})).item,null);
 raw.item.id='785';raw.sources=[{kind:'vendor',name:'Seller',zone:'Zone',evidence:'vendor_listing',source_id:'0x10'},{kind:'vendor',name:'Other',zone:'Zone',evidence:'vendor_listing',source_id:true}];
 assert.deepEqual((await read({id:785})).sources.map(s=>s.sourceId),[null,null]);
});
