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
