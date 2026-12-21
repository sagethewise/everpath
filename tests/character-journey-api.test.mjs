import test from 'node:test';import assert from 'node:assert/strict';
import {loadSpells,loadRecipes,loadQuestLeads,loadGraph} from '../src/lib/character-journey-api.ts';
const signal=new AbortController().signal;
test('Everpath uses same-origin DB catalogue and rejects mismatched cursors',async t=>{
 const f=t.mock.method(globalThis,'fetch',async(path,options)=>{assert.equal(path,'/__everpath/spell-catalogue');assert.deepEqual(JSON.parse(options.body),{class:'druid',after:0,limit:100});return Response.json({source:'supabase-archive',rows:[{spell_id:10}],nextAfter:10})});
 assert.deepEqual(await loadSpells(true,'druid',0,signal),{rows:[{spell_id:10}],next:null,partial:false});
 f.mock.mockImplementation(async()=>Response.json({source:'supabase-archive',rows:[{spell_id:10}],nextAfter:11}));await assert.rejects(loadSpells(true,'druid',0,signal));
});
test('Dungeon Diaries recipe adapter refuses editorial snapshot fallback, validates profession',async t=>{
 const f=t.mock.method(globalThis,'fetch',async(path)=>{assert.match(path,/^\/api\/recipe-finder\?profession=alchemy/);return Response.json({mode:'snapshot',recipes:[],total:0})});await assert.rejects(loadRecipes(false,'alchemy',0,signal));
 f.mock.mockImplementation(async()=>Response.json({mode:'supabase',recipes:[{id:10,professionSlug:'cooking'}],total:1}));await assert.rejects(loadRecipes(false,'alchemy',0,signal));
 f.mock.mockImplementation(async()=>Response.json({mode:'supabase',recipes:[{id:10,professionSlug:'alchemy'}],total:2}));assert.equal((await loadRecipes(false,'alchemy',0,signal)).next,1);
});
test('journey and graph request exact source identities and no unverified fallback',async t=>{
 const f=t.mock.method(globalThis,'fetch',async()=>Response.json({source:'supabase-archive',kind:'class',slug:'druid',valid:true,rows:[{id:1}],total:2}));
 assert.equal((await loadQuestLeads(false,'class','druid',signal)).partial,true);await assert.rejects(loadQuestLeads(false,'class','rogue',signal));
 f.mock.mockImplementation(async()=>Response.json({source:'supabase-archive',rootId:12,exists:true,truncated:false,nodes:[],edges:[]}));await assert.rejects(loadGraph(true,13,signal));
});
