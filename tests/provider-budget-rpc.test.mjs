import test from 'node:test';
import assert from 'node:assert/strict';
import {createProviderBudget} from '../scripts/provider-budget-rpc.mjs';
import {createForeverFetch} from '../scripts/forever-budget.mjs';
const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'synthetic-server-test-key'};
const url=id=>'https://foreverdb.net/api/v1/items/'+id;
test('quota client only accepts explicit boolean decisions and refuses redirects',async()=>{
 for(const value of [true,false,null,{},'true']){
  const consume=createProviderBudget({env,send:async(u,init)=>{assert.equal(u.pathname,'/rest/v1/rpc/everpath_consume_provider_budget');assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');return Response.json(value)}});
  assert.equal(await consume(),typeof value==='boolean'?value:null);
 }
 assert.equal(await createProviderBudget({env:{},send:()=>{throw Error('unexpected')}})(),null);
 assert.equal(await createProviderBudget({env,send:async()=>{throw Error('offline')}})(),null);
});
test('separate instances share admission and cache hits do not spend quota',async()=>{
 let budget=2,calls=0,checks=0;
 const options={globalBudget:async()=>{checks++;return budget-->0},fetchImpl:async()=>Response.json({call:++calls})};
 const a=createForeverFetch(options),b=createForeverFetch(options);
 assert.equal((await a(url(1))).status,200);
 assert.equal((await a(url(1))).status,200);
 assert.equal((await b(url(2))).status,200);
 assert.equal((await a(url(3))).status,429);
 assert.equal(calls,2);assert.equal(checks,3);
});
test('counter outage and invalid decisions fail closed without provider calls',async()=>{
 for(const decision of [null,false,undefined,'true']){
  const get=createForeverFetch({globalBudget:async()=>decision,fetchImpl:async()=>{assert.fail('provider must not be called')}});
  assert.equal((await get(url(1))).status,429);
 }
 const get=createForeverFetch({globalBudget:async()=>{throw Error('offline')},fetchImpl:async()=>{assert.fail('provider must not be called')}});
 assert.equal((await get(url(1))).status,429);
});

test('provider counter outage is throttled and recovers after cooldown',async()=>{
 let clock=0,calls=0;
 const consume=createProviderBudget({env,now:()=>clock,send:async()=>++calls===1?new Response('',{status:503}):Response.json(true)});
 assert.equal(await consume(),null);assert.equal(await consume(),null);assert.equal(calls,1);
 clock=5001;assert.equal(await consume(),true);assert.equal(calls,2);
});
test('invalid or future-dated shared provider cache entries are ignored',async()=>{
 for(const saved of [{status:200,at:1001,body:'{"id":9}'},{status:200,at:999,body:'not json'},{status:200,at:999,body:'{"error":"unavailable"}'},{status:200,at:999,body:'{"partial":true}'}]){
  let calls=0;const cache={get:async k=>k.startsWith('response:')?saved:null,set:async()=>{}};
  const get=createForeverFetch({now:()=>1000,sharedCache:cache,fetchImpl:async()=>{calls++;return Response.json({id:1})}});
  assert.deepEqual(await (await get(url(1))).json(),{id:1});assert.equal(calls,1);
 }
});
test('invalid live JSON and partial payloads never become reusable cache hits',async()=>{
 for(const body of ['not json','{"partial":true}','{"error":"unavailable"}']){
  let calls=0,sets=0;const cache={get:async()=>null,set:async()=>{sets++}};
  const get=createForeverFetch({sharedCache:cache,fetchImpl:async()=>{calls++;return new Response(body,{headers:{'Content-Type':'application/json'}})}});
  await get(url(1));await get(url(1));assert.equal(calls,2);assert.equal(sets,0);
 }
});
