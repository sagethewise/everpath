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

test('many distinct clients share an instance-wide outage fallback ceiling',async()=>{
 const s=setup({decision:null});
 for(let i=1;i<=60;i++)assert.equal((await s.handle(request('quest-detail',{id:i},'192.0.2.'+i))).status,200);
 assert.equal((await s.handle(request('quest-detail',{id:61},'192.0.2.61'))).status,429);
 assert.equal(s.calls(),60);
});
test('concurrent distinct requests are bounded before shared counter and released after completion',async()=>{
 let release;const gate=new Promise(r=>release=r);let calls=0;
 const handle=createServerHandler({env:{VERCEL:'1',API_WINDOW_KEY:'test'},now:()=>0,maxActive:2,checkWindow:async()=>true,createRoutes:()=>new Map([['quest-detail',async()=>{calls++;await gate;return {quests:[1]}}]])});
 const first=handle(request('quest-detail',{id:1})),second=handle(request('quest-detail',{id:2},'192.0.2.11'));
 while(calls<2)await new Promise(r=>setImmediate(r));
 try{assert.equal((await handle(request('quest-detail',{id:3},'192.0.2.12'))).status,429)}finally{release()}
 await Promise.all([first,second]);
 assert.equal((await handle(request('quest-detail',{id:4},'192.0.2.13'))).status,200);
});

test('equivalent IPv6 and mapped IPv4 addresses share their admission window',async()=>{
 for(const pair of [['2001:db8::1','2001:0DB8:0:0:0:0:0:1'],['192.0.2.10','::ffff:192.0.2.10']]){
  const s=setup();
  for(let i=0;i<180;i++)assert.equal((await s.handle(request('quest-detail',{id:1},pair[i%2]))).status,200);
  assert.equal((await s.handle(request('quest-detail',{id:1},pair[1]))).status,429);
 }
 const s=setup();
 for(const ip of ['192.0.2.1, 192.0.2.2','fe80::1%eth0','unknown'])assert.equal((await s.handle(request('quest-detail',{id:1},ip))).status,403);
});
test('slow request bodies time out and release reading capacity',async()=>{
 let calls=0;
 const handle=createServerHandler({env:{VERCEL:'1',API_WINDOW_KEY:'test'},bodyTimeoutMs:20,maxReading:1,checkWindow:async()=>true,createRoutes:()=>new Map([['quest-detail',async()=>{calls++;return {quests:[1]}}]])});
 let cancelled=false;
 const slow=new Request(origin+'/__everpath/quest-detail',{method:'POST',headers:{origin,'content-type':'application/json','x-vercel-forwarded-for':'192.0.2.1'},body:new ReadableStream({start(){},cancel(){cancelled=true}}),duplex:'half'});
 const pending=handle(slow);
 assert.equal((await handle(request('quest-detail',{id:2},'192.0.2.2'))).status,429);
 assert.equal((await pending).status,408);
 assert.equal(cancelled,true);assert.equal(calls,0);
 assert.equal((await handle(request())).status,200);assert.equal(calls,1);
});

test('ambiguous route selectors are rejected without route work',async()=>{
 const s=setup();
 for(const path of ['/__everpath/quest-detail?route=vendor','/api/everpath?route=quest-detail&route=quest-detail','/unrelated?route=quest-detail']){
  const r=await s.handle(new Request(origin+path,{method:'POST',headers:{origin,'content-type':'application/json','x-vercel-forwarded-for':'192.0.2.10'},body:'{"id":1}'}));
  assert.equal(r.status,404);
 }
 assert.equal(s.calls(),0);assert.equal(s.checks(),0);
 const r=await s.handle(new Request(origin+'/api/everpath?route=quest-detail',{method:'POST',headers:{origin,'content-type':'application/json','x-vercel-forwarded-for':'192.0.2.10'},body:'{"id":1}'}));
 assert.equal(r.status,200);assert.equal(s.calls(),1);
});
test('unsafe JSON structures fail before shared quota or route calls',async()=>{
 const s=setup();
 for(const body of [JSON.parse('{"__proto__":{"polluted":true}}'),{a:{constructor:{prototype:{polluted:true}}}},{nested:JSON.parse('['.repeat(14)+'0'+']'.repeat(14))}]){
  const r=await s.handle(request('quest-detail',body));assert.equal(r.status,400);assert.deepEqual(await r.json(),{error:'Invalid request parameters'});
 }
 assert.equal(s.calls(),0);assert.equal(s.checks(),0);assert.equal({}.polluted,undefined);
});
test('large JSON node count is rejected before backend work',async()=>{
 let calls=0;
 const handle=createServerHandler({env:{},createRoutes:()=>new Map([['ah-quote',async()=>{calls++;return {ok:true}}]])});
 const r=await handle(request('ah-quote',{items:Array(2050).fill(0)}));
 assert.equal(r.status,400);assert.equal(calls,0);
});
test('validation error response does not expose internal details',async()=>{
 const handle=createServerHandler({env:{},createRoutes:()=>new Map([['quest-detail',async()=>{throw Error('Invalid provider response: synthetic-private-value')} ]])});
 const r=await handle(request());assert.equal(r.status,400);assert.deepEqual(await r.json(),{error:'Invalid request parameters'});
});
