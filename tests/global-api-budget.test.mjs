import test from 'node:test';
import assert from 'node:assert/strict';
import {createServerHandler} from '../scripts/server-handler.mjs';
import {createApiBudget} from '../scripts/api-budget-rpc.mjs';
const origin='https://everpath.example';
const request=(id,ip)=>new Request(origin+'/__everpath/quest-detail',{method:'POST',headers:{origin,'content-type':'application/json','x-vercel-forwarded-for':ip},body:JSON.stringify({id})});
test('global admission spans independent instances and preserves already cached results',async()=>{
 let tokens=2,calls=0,checks=0;
 const opts={env:{VERCEL:'1',VERCEL_ENV:'production',API_WINDOW_KEY:'test'},checkWindow:async()=>true,checkGlobal:async()=>{checks++;return tokens-->0},createRoutes:()=>new Map([['quest-detail',async()=>{calls++;return {quests:[1]}}]])};
 const a=createServerHandler(opts),b=createServerHandler(opts);
 assert.equal((await a(request(1,'192.0.2.1'))).status,200);
 assert.equal((await b(request(2,'192.0.2.2'))).status,200);
 assert.equal((await a(request(3,'192.0.2.3'))).status,429);
 assert.equal((await b(request(4,'192.0.2.4'))).status,429);
 assert.equal((await a(request(1,'192.0.2.5'))).status,200);
 assert.equal(calls,2);assert.equal(checks,4);
});
test('global counter failure denies new work and leaves existing cached data available',async()=>{
 let available=true,calls=0;
 const handle=createServerHandler({env:{VERCEL:'1',VERCEL_ENV:'production',API_WINDOW_KEY:'test'},checkWindow:async()=>true,checkGlobal:async()=>{if(!available)throw Error('offline');return true},createRoutes:()=>new Map([['quest-detail',async()=>{calls++;return {quests:[1]}}]])});
 assert.equal((await handle(request(1,'192.0.2.1'))).status,200);
 available=false;
 assert.equal((await handle(request(2,'192.0.2.2'))).status,429);
 assert.equal((await handle(request(1,'192.0.2.3'))).status,200);
 assert.equal(calls,1);
});
test('shared RPC uses environment scope and suppresses repeated denial or outage calls',async()=>{
 for(const [decision,expected] of [[false,false],['invalid',null]]){
  let calls=0;
  const check=createApiBudget({env:{VERCEL_ENV:'preview',SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'synthetic-test-key'},send:async(url,init)=>{calls++;assert.equal(url.pathname,'/rest/v1/rpc/everpath_consume_api_budget');assert.deepEqual(JSON.parse(init.body),{p_scope:'preview'});assert.equal(init.redirect,'error');return Response.json(decision)}});
  assert.equal(await check(),expected);assert.equal(await check(),expected);assert.equal(calls,1);
 }
});
test('isolated multi-client burst never exceeds configured simultaneous backend work',async()=>{
 let release;const gate=new Promise(r=>release=r);let calls=0,peak=0,active=0;
 const handle=createServerHandler({env:{VERCEL:'1',VERCEL_ENV:'preview',API_WINDOW_KEY:'test'},maxActive:8,maxReading:64,checkWindow:async()=>true,checkGlobal:async()=>true,createRoutes:()=>new Map([['quest-detail',async()=>{calls++;active++;peak=Math.max(peak,active);try{await gate;return {quests:[1]}}finally{active--}}]])});
 const requests=Array.from({length:48},(_,i)=>handle(request(i+1,'192.0.2.'+(i+1))));
 try{for(let i=0;i<100&&calls<8;i++)await new Promise(r=>setImmediate(r));assert.equal(calls,8);await new Promise(r=>setImmediate(r))}finally{release()}
 const responses=await Promise.all(requests);
 assert.equal(peak,8);assert.equal(responses.filter(r=>r.status===200).length,8);assert.equal(responses.filter(r=>r.status===429).length,40);
 assert.equal((await handle(request(99,'192.0.2.99'))).status,200);
});
