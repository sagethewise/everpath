import test from 'node:test';
import assert from 'node:assert/strict';
import {archiveScope,createArchivedProviderFetch} from '../scripts/provider-archive-read.mjs';
const now=()=>Date.parse('2026-12-18T12:00:00Z');
const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-secret'};
const url='https://foreverdb.net/api/v1/vendors?zone=Darkshore&limit=100&offset=0';
const saved=(hours=1)=>({data:[{id:12,name:'Vendor'}],meta:{pagination:{total:1},provider:'ForeverDB'},fetchedAt:new Date(now()-hours*3600000).toISOString()});
test('archive only accepts exact approved GET requests',()=>{
 assert.deepEqual(JSON.parse(JSON.stringify(archiveScope(url))),{path:'vendors',params:{zone:'Darkshore',limit:'100',offset:'0'}});
 for(const u of ['https://evil.test/api/v1/vendors','https://foreverdb.net/api/v1/articles','https://foreverdb.net/api/v1/vendors?zone=A&zone=B','https://foreverdb.net/api/v1/vendors?unknown=1'])assert.equal(archiveScope(u),null);
 assert.equal(archiveScope(url,{method:'POST'}),null);
});
test('fresh archive skips upstream and preserves pagination',async()=>{
 let live=0,db=0;
 const get=createArchivedProviderFetch({env,now,liveFetch:async()=>{live++;return Response.json({live:true})},send:async(u,init)=>{db++;assert.equal(u.pathname,'/rest/v1/rpc/everpath_provider_archive_read');assert.deepEqual(JSON.parse(init.body),{p_path:'vendors',p_params:{zone:'Darkshore',limit:'100',offset:'0'}});assert.equal(init.redirect,'error');return Response.json(saved())}});
 const a=await get(url);assert.equal(a.headers.get('X-Everpath-Source'),'foreverdb-archive');assert.deepEqual(await a.json(),{data:saved().data,meta:saved().meta});
 await get(url);assert.equal(live,0);assert.equal(db,1);
});
test('older archive uses live API first, falls back only for availability errors',async()=>{
 for(const status of [200,402,429,503,404,401]){
  const get=createArchivedProviderFetch({env,now,liveFetch:async()=>new Response('{}',{status}),send:async()=>Response.json(saved(48))});
  const r=await get(url);const recovered=[402,429,503].includes(status);assert.equal(r.status,recovered?200:status);assert.equal(r.headers.get('X-Everpath-Source'),recovered?'foreverdb-archive-stale':null);
 }
});
test('database outage, old record, identity mismatch and missing credentials retain live result',async()=>{
 for(const send of [async()=>{throw Error('down')},async()=>Response.json(saved(192)),async()=>Response.json(null),async()=>Response.json({...saved(),data:{id:99}})]){
  const get=createArchivedProviderFetch({env,now,liveFetch:async()=>Response.json({live:true}),send});
  assert.deepEqual(await (await get('https://foreverdb.net/api/v1/vendors/12')).json(),{live:true});
 }
});
test('network outage uses a bounded stale archive but cancellation propagates',async()=>{
 const get=createArchivedProviderFetch({env,now,liveFetch:async()=>{throw Error('network')},send:async()=>Response.json(saved(48))});
 assert.equal((await get(url)).headers.get('X-Everpath-Source'),'foreverdb-archive-stale');
 const controller=new AbortController();controller.abort();await assert.rejects(get(url,{signal:controller.signal}));
});

import {createAtlasDetailsService} from '../scripts/atlas-details.mjs';
test('worker-managed stale archive does not refresh via provider',async()=>{
 let calls=0;
 const get=createArchivedProviderFetch({env,now,workerManaged:true,liveFetch:async()=>{calls++;throw Error('unexpected live request')},send:async()=>Response.json(saved(120))});
 const r=await get(url);assert.equal(r.status,200);assert.equal(r.headers.get('X-Everpath-Source'),'foreverdb-archive-stale');assert.equal(calls,0);
});
test('archived quest detail needs no ForeverDB key and preserves freshness',async()=>{
 let calls=0,reads=0;
 const fetchImpl=createArchivedProviderFetch({env,now,workerManaged:true,liveFetch:async()=>{calls++;throw Error('unexpected live request')},send:async(u,init)=>{reads++;assert.equal(u.pathname,'/rest/v1/rpc/everpath_quest_archive_read');assert.deepEqual(JSON.parse(init.body),{p_id:8});return Response.json({data:{id:8,name:"A Rogue's Deal",level:5,requiredLevel:1,side:'Horde',starts:[],ends:[]},meta:{},fetchedAt:new Date(now()-48*3600000).toISOString()})}});
 const service=createAtlasDetailsService({env,fetchImpl,archiveEnabled:true,now});const r=await service.quest({id:8});assert.equal(r.quest.id,8);assert.equal(r.quest.name,"A Rogue's Deal");assert.equal(r.archiveFreshness.source,'foreverdb-archive-stale');assert.equal(calls,0);assert.equal(reads,1);
});
