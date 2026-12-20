import test from 'node:test';
import assert from 'node:assert/strict';
import {createCatalogueServices} from '../scripts/catalogue-service.mjs';
test('spell catalogue uses bounded archive RPC and class filters',async()=>{
 const calls=[];const services=createCatalogueServices({rpc:async (...args)=>{calls.push(args);return {rows:[]}}});
 await services.spells({class:'rogue',after:53,limit:20,search:'Backstab'});
 assert.deepEqual(calls,[['everpath_spell_catalogue_page',{p_after:53,p_limit:20,p_class:'rogue',p_search:'Backstab'}]]);
 await assert.rejects(services.spells({limit:101}),/Invalid/);
 await assert.rejects(services.spells({class:'unknown'}),/Invalid/);
});
test('profession catalogue uses archive only and retains null skill',async()=>{
 const result={rows:[{recipe_id:1277779,learn_at_skill:null}]};const calls=[];
 const services=createCatalogueServices({rpc:async (...args)=>{calls.push(args);return result}});
 assert.equal(await services.professions({profession:'alchemy'}),result);
 assert.deepEqual(calls,[['everpath_profession_recipe_page',{p_profession:'alchemy',p_after:0,p_limit:50}]]);
 await assert.rejects(services.professions({profession:'unknown'}),/Invalid/);
});
test('class journal verifies identity and only uses DB RPC',async()=>{
 const calls=[];const svc=createCatalogueServices({rpc:async(...args)=>{calls.push(args);return {source:'supabase-archive',class:'druid',rows:[],trainers:[],quests:[]}}});
 await svc.classJournal({class:'druid'});assert.deepEqual(calls,[['everpath_class_journal',{p_class:'druid'}]]);await assert.rejects(svc.classJournal({class:'rogue'}));await assert.rejects(svc.classJournal({class:'invalid'}));
});
test('reputation preserves absent rewards and rejects mismatched quest',async()=>{
 const svc=createCatalogueServices({rpc:async()=>({source:'supabase-archive',id:5507,requirements:[{id:529,standing:7}],rewards:[]})});
 assert.deepEqual((await svc.questReputation({id:5507})).rewards,[]);await assert.rejects(svc.questReputation({id:5508}));
});
