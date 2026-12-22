import test from 'node:test';import assert from 'node:assert/strict';import {createItemCatalogueService} from '../scripts/item-catalogue-service.mjs';
test('bounded item catalogue reads saved RPC only',async()=>{const s=createItemCatalogueService({rpc:async(n,p)=>{assert.equal(n,'everpath_item_catalogue_page');assert.deepEqual(p,{p_after:0,p_limit:50,p_search:'785'});return {source:'supabase-archive',rows:[{id:785}],nextAfter:null}}});assert.equal((await s.page({search:' 785 '})).rows[0].id,785)});
test('invalid queries never reach archive',async()=>{const s=createItemCatalogueService({rpc:async()=>assert.fail()});for(const q of [{limit:101},{after:-1},{search:42},{search:'x'.repeat(101)}])await assert.rejects(()=>s.page(q),/Invalid/);await assert.rejects(()=>s.detail({id:0}),/Invalid/)});
test('detail validates identity and supports missing items',async()=>{const base={source:'supabase-archive',recipes:[],quests:[],spells:[],creatures:[]};const s=createItemCatalogueService({rpc:async(_,p)=>({...base,item:p.p_id===1?null:{id:42}})});assert.equal((await s.detail({id:1})).item,null);await assert.rejects(()=>s.detail({id:2}),/unavailable/)});
test('invalid pagination cannot loop',async()=>{const s=createItemCatalogueService({rpc:async()=>({source:'supabase-archive',rows:[],nextAfter:3})});await assert.rejects(()=>s.page({after:3}),/unavailable/)});
test('item detail brings its dungeon loot and sources along',async()=>{
 const rpc=async f=>f==='everpath_item_catalogue_detail'?{source:'supabase-archive',item:{id:9469},recipes:[],quests:[],spells:[],creatures:[]}
  :f==='everpath_item_instance_loot'?{source:'supabase-archive',itemId:9469,total:1,rows:[{instance_id:'209',instance_name:"Zul'Farrak",kind:'dungeon',scope:'boss',boss:"Gahz'rilla",wing_slug:null,wing_status:'instance'}]}
  :{source:'supabase-archive',item:{id:9469,name:"Gahz'rilla Scale Armor"},sources:[]};
 const r=await createItemCatalogueService({rpc}).detail({id:9469});
 assert.equal(r.loot.rows[0].boss,"Gahz'rilla");assert.deepEqual(r.sources,[]);
});
test('an item still opens when its extra sections fail',async()=>{
 const rpc=async f=>{if(f!=='everpath_item_catalogue_detail')throw Error('down');return {source:'supabase-archive',item:{id:5},recipes:[],quests:[],spells:[],creatures:[]}};
 const r=await createItemCatalogueService({rpc}).detail({id:5});
 assert.equal(r.item.id,5);assert.equal('loot' in r||'sources' in r,false);
});
