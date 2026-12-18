import test from 'node:test';
import assert from 'node:assert/strict';
import {createAddonCoverageService} from '../scripts/addon-coverage.mjs';
const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-secret'};
const data={schemaVersion:1,records:[{addon:'explorer',kind:'npc_observation',quality:'observed',count:4,payload:'never expose'},{addon:'collector',kind:'quest_observation',quality:'needs_review',count:2}]};
test('coverage reads database first, strips unknown fields and caches results',async()=>{
 let calls=0,time=0;
 const service=createAddonCoverageService({env,now:()=>time,send:async(url,init)=>{
  calls++;assert.equal(url.pathname,'/rest/v1/rpc/everpath_addon_coverage');assert.equal(init.method,'POST');assert.equal(init.redirect,'error');return Response.json(data);
 }});
 const result=await service({});assert.equal(result.total,6);assert.equal(result.observed,4);assert.equal(result.needsReview,2);assert.equal(result.status,'available');assert.doesNotMatch(JSON.stringify(result),/never expose|test-secret/);
 await service({});assert.equal(calls,1);time=60001;await service({});assert.equal(calls,2);
});
test('coverage fails closed without credentials, or on malformed upstream responses',async()=>{
 const missing=createAddonCoverageService({env:{},send:()=>{throw Error('must not call')}});
 assert.equal((await missing({})).total,null);
 for(const body of [{schemaVersion:1,records:[{addon:'unknown',count:3}]},{schemaVersion:1,records:[{...data.records[0],count:-1}]},{schemaVersion:1,records:[data.records[0],data.records[0]]}]){
  const service=createAddonCoverageService({env,send:async()=>Response.json(body)});
  assert.equal((await service({})).status,'unavailable');
 }
 await assert.rejects(missing({filter:'arbitrary'}),/Invalid/);
});
test('coverage concurrent requests deduplicate and outages are not cached',async()=>{
 let calls=0;const service=createAddonCoverageService({env,send:async()=>{calls++;return calls===1?new Response('',{status:503}):Response.json(data)}});
 const results=await Promise.all([service({}),service({})]);assert.equal(calls,1);assert.equal(results[0].status,'unavailable');assert.equal(results[1].status,'unavailable');assert.equal((await service({})).total,6);assert.equal(calls,2);
});
