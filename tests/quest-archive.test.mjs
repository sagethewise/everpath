import test from 'node:test';import assert from 'node:assert/strict';import {createQuestSource,createQuestArchive} from '../scripts/quest-archive.mjs';
test('catalog preserves public provenance without developer metadata and validates offset',async()=>{const s=createQuestSource({env:{FOREVERDB_API_KEY:'fixture'},fetchImpl:async url=>{assert.equal(new URL(url).searchParams.get('offset'),'100');return Response.json({data:[{id:1,name:'A quest',zone:'Durotar',sources:[{licence:'GPL-3.0'}]}],meta:{total:101,offset:100,client:'not-public'}})}});const p=await s.page(100);assert.equal(p.rows[0].payload.sources[0].licence,'GPL-3.0');assert.equal(p.meta.client,undefined);assert.equal(p.terminal,true)});
test('saved quest reader checks identity, pins database and does not return raw archive',async()=>{const a=createQuestArchive({env:{SUPABASE_SECRET_KEY:'fixture',NEXT_PUBLIC_SUPABASE_URL:'https://sabqnocmojsvqchufplj.supabase.co'},fetchImpl:async (url,init)=>{assert.equal(new URL(url).pathname,'/rest/v1/rpc/everpath_read_quest');assert.equal(init.redirect,'error');return Response.json({quest:{id:3525,name:'Quest'},savedAt:'2026-12-14',raw:{private:'not returned'}})}});const r=await a.readQuest(3525);assert.equal(r.quest.id,3525);assert.equal(r.raw,undefined)});
test('canonical chain overrides the raw snapshot, preserving alternative and unresolved ID links',async()=>{
 const calls=[];const a=createQuestArchive({env:{SUPABASE_SECRET_KEY:'fixture',NEXT_PUBLIC_SUPABASE_URL:'https://sabqnocmojsvqchufplj.supabase.co'},fetchImpl:async(url,init)=>{
 const fn=new URL(url).pathname.split('/').pop();calls.push(fn);assert.deepEqual(JSON.parse(init.body),{p_id:10});
 if(fn==='everpath_quest_catalogue_detail')return Response.json({source:'supabase-archive',quest:{id:10,name:'Test quest',status:'detailed',chain:{previous:[{id:9,name:null,relation:'One of these first',source:'addon'}],next:[]}}});
 return Response.json({savedAt:'2026-12-19',quest:{id:10,name:'Test quest',starts:[{id:1,name:'NPC'}],chain:{previous:[],next:[]}}});
 }});
 const result=await a.readCanonicalQuest(10);assert.equal(result.quest.starts[0].id,1);assert.equal(result.quest.chain.previous[0].id,9);assert.equal(result.quest.chain.previous[0].name,'Quest #9');assert.equal(result.quest.chain.previous[0].relation,'One of these first');assert.equal(result.quest.detailAvailable,true);assert.equal(calls.length,2);
});
test('indexed quest retains chain without requiring missing full detail',async()=>{
 let calls=0;const a=createQuestArchive({env:{SUPABASE_SECRET_KEY:'fixture',SUPABASE_URL:'https://sabqnocmojsvqchufplj.supabase.co'},fetchImpl:async()=>{calls++;return Response.json({source:'supabase-archive',quest:{id:10,name:'Pending',status:'indexed',chain:{previous:[],next:[]}}})}});
 const result=await a.readCanonicalQuest(10);assert.equal(result.quest.detailAvailable,false);assert.deepEqual(result.quest.starts,[]);assert.equal(calls,1);
});
test('instance relation response must have the exact requested slug',async()=>{
 const a=createQuestArchive({env:{SUPABASE_SECRET_KEY:'fixture',SUPABASE_URL:'https://sabqnocmojsvqchufplj.supabase.co'},fetchImpl:async()=>Response.json({source:'supabase-archive',slug:'maraudon',rows:[{id:10,name:'Parent quest',status:'indexed'}]})});
 assert.equal(await a.readInstanceQuests('maraudon-orange'),null);assert.equal((await a.readInstanceQuests('maraudon')).length,1);
});
