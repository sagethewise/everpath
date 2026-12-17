import test from 'node:test';
import assert from 'node:assert/strict';
import {createServerHandler} from '../scripts/server-handler.mjs';

const origin='https://everpath.example';
function request(route='quest-detail',body={id:1},ip='192.0.2.10'){
 return new Request(origin+'/__everpath/'+route,{method:'POST',headers:{origin,'content-type':'application/json','x-vercel-forwarded-for':ip},body:JSON.stringify(body)});
}
function setup({env={VERCEL:'1',API_WINDOW_KEY:'test'},decision=true,clock=()=>0}={}){
 let calls=0,checks=0;
 const handle=createServerHandler({env,now:clock,logger:{error(){}},checkWindow:async()=>{checks++;return decision},createRoutes:()=>new Map([['quest-detail',async()=>{calls++;return {id:1,name:'fixture',quests:[{id:1}]}}]])});
 return {handle,calls:()=>calls,checks:()=>checks};
}
test('cache hits count toward local admission ceiling',async()=>{
 const s=setup();
 for(let i=0;i<180;i++)assert.equal((await s.handle(request())).status,200);
 assert.equal(s.calls(),1);assert.equal(s.checks(),1);
 const denied=await s.handle(request());assert.equal(denied.status,429);assert.equal(denied.headers.get('retry-after'),'60');
});
test('missing key and unavailable counter both bound uncached work',async()=>{
 for(const config of [{env:{VERCEL:'1'}},{decision:null}]){
  const s=setup(config);
  for(let i=1;i<=30;i++)assert.equal((await s.handle(request('quest-detail',{id:i}))).status,200);
  assert.equal((await s.handle(request('quest-detail',{id:31}))).status,429);
  assert.equal(s.calls(),30);
 }
});
test('shared denial blocks subsequent cache hits for the client',async()=>{
 const s=setup({decision:false});
 assert.equal((await s.handle(request())).status,429);
 assert.equal((await s.handle(request())).status,429);
 assert.equal(s.calls(),0);assert.equal(s.checks(),1);
});
test('local window resets and validates forwarded IP',async()=>{
 let time=0;const s=setup({clock:()=>time});
 for(let i=0;i<180;i++)assert.equal((await s.handle(request())).status,200);
 assert.equal((await s.handle(request())).status,429);
 time=60001;assert.equal((await s.handle(request())).status,200);
 assert.notEqual((await s.handle(request('quest-detail',{id:1},'invalid'))).status,200);
 assert.equal((await s.handle(request('quest-detail',{id:2},'2001:db8::1'))).status,200);
});
test('health is minimal and API responses are noindex',async()=>{
 const s=setup();
 const r=await s.handle(new Request(origin+'/__everpath/health'));
 assert.deepEqual(await r.json(),{status:'ok'});assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow');
 const q=await s.handle(request());assert.equal(q.headers.get('x-robots-tag'),'noindex, nofollow');
});
