import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,readFile} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {createForeverFetch} from '../scripts/forever-budget.mjs';
const path=n=>`https://foreverdb.net/api/v1/items/${n}`;
const headers={'X-API-Key':'private-test-key'};
test('all endpoints share one minute budget and cached/concurrent reads spend it once',async()=>{
 let time=Date.UTC(2026,10,13),n=0;const get=createForeverFetch({now:()=>time,minuteLimit:2,fetchImpl:async()=>{n++;return Response.json({id:n})}});
 const [a,b]=await Promise.all([get(path(1),{headers}),get(path(1),{headers})]);assert.deepEqual(await a.json(),await b.json());assert.equal(n,1);
 await get('https://foreverdb.net/api/v1/vendors/2',{headers});assert.equal((await get(path(3),{headers})).status,429);assert.equal(n,2);
 await get(path(1),{headers});assert.equal(n,2);time+=60001;assert.equal((await get(path(3),{headers})).status,200);assert.equal(n,3);
});
test('the daily counter survives a server restart, contains no key and resets at UTC midnight',async()=>{
 const folder=await mkdtemp(join(tmpdir(),'everpath-budget-')),ledgerFile=join(folder,'usage.json');let time=Date.UTC(2026,10,13,23,59);
 const opts={ledgerFile,dayLimit:1,now:()=>time,fetchImpl:async()=>Response.json({ok:true})};await createForeverFetch(opts)(path(1),{headers});
 const restarted=createForeverFetch(opts);assert.equal((await restarted(path(2),{headers})).status,429);assert.equal((await readFile(ledgerFile,'utf8')).includes('private'),false);time+=60001;assert.equal((await restarted(path(2),{headers})).status,200);
});
test('429 honors Retry-After globally and does not retry automatically',async()=>{
 let time=Date.UTC(2026,10,13),n=0;const get=createForeverFetch({now:()=>time,fetchImpl:async()=>{n++;return new Response('{}',{status:429,headers:{'Retry-After':'120'}})}});
 assert.equal((await get(path(1),{headers})).status,429);time+=61000;assert.equal((await get(path(2),{headers})).status,429);assert.equal(n,1);time+=60000;await get(path(2),{headers});assert.equal(n,2);
});
test('402 stops further provider requests until UTC reset, including a different local key',async()=>{
 let time=Date.UTC(2026,10,13),n=0;const get=createForeverFetch({now:()=>time,fetchImpl:async()=>{n++;return new Response('{}',{status:402})}});
 await get(path(1),{headers});await get(path(2),{headers:{'X-API-Key':'second-key'}});assert.equal(n,1);time+=86400000;await get(path(2),{headers});assert.equal(n,2);
});
test('Blizzard calls bypass the ForeverDB budget; separate credentials never share cached records',async()=>{
 let n=0;const get=createForeverFetch({minuteLimit:2,fetchImpl:async()=>Response.json({call:++n})});
 await get('https://eu.api.blizzard.com/data/wow/pet/1');await get(path(1),{headers});const r=await get(path(1),{headers:{'X-API-Key':'another-key'}});assert.equal((await r.json()).call,3);assert.equal((await get(path(2),{headers})).status,429);
});

test('legacy and official API hosts share quota, cache, and app identification',async()=>{
 const seen=[];const get=createForeverFetch({minuteLimit:1,fetchImpl:async(input,init)=>{seen.push({url:String(input),agent:new Headers(init.headers).get('User-Agent'),redirect:init.redirect});return Response.json({data:{id:1}})}});
 await get('https://foreverdb.net/api/v1/items/1',{headers});await get('https://api.foreverdb.net/api/v1/items/1',{headers});assert.equal(seen.length,1);assert.equal(seen[0].url,'https://api.foreverdb.net/api/v1/items/1');assert.match(seen[0].agent,/Everpath.*https:\/\/everpath\.zindangunlukleri\.com/);assert.equal(seen[0].redirect,'error');assert.equal((await get('https://api.foreverdb.net/api/v1/items/2',{headers})).status,429);
});
