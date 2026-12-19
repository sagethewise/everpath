import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogCache} from '../scripts/catalog-cache.mjs'
test('coalesces equivalent queries, separates faction, expires and skips auctions', async()=>{
 let clock=0, calls=0
 const get=catalogCache(()=>clock), handler=async()=>({rows:[++calls]})
 await Promise.all([get('vendor',{id:1,f:'A'},handler),get('vendor',{f:'A',id:1},handler)])
 await get('vendor',{id:1,f:'A'},handler)
 assert.equal(calls,1)
 await get('vendor',{id:1,f:'H'},handler)
 clock=300001
 await get('vendor',{id:1,f:'A'},handler)
 await get('ah-quote',{},handler)
 await get('ah-quote',{},handler)
 assert.equal(calls,5)
})
test('failed, partial and empty reads are retried',async()=>{
 const get=catalogCache()
 await assert.rejects(get('travel',{},()=>{throw Error('offline')}))
 for(const result of [{rows:[]},{partial:true,rows:[1]},{error:true,rows:[1]},{rows:[2]}])
   assert.deepEqual(await get('travel',{},()=>result),result)
})

test('archive and degraded source evidence cannot become fresh cache hits',async()=>{
 for(const marker of [{archiveFreshness:{source:'foreverdb-archive-stale'}},{archivePages:[{source:'foreverdb-archive'}]},{archive:{partial:true}},{databaseEvidence:{count:1}},{sourceStatus:{foreverdb:'limited'}},{status:'addon-only'}]){
  const get=catalogCache();let calls=0;
  const handler=()=>({...marker,rows:[++calls]});
  await get('vendor',{id:1},handler);
  assert.equal((await get('vendor',{id:1},handler)).rows[0],2);
 }
});
test('cached response is isolated from callers and expiry does not keep stale entries',async()=>{
 let now=0,calls=0;const get=catalogCache(()=>now);
 const handler=()=>({rows:[{name:'original',call:++calls}]});
 const a=await get('vendor',{id:1},handler);a.rows[0].name='changed';
 assert.equal((await get('vendor',{id:1},handler)).rows[0].name,'original');
 now=300001;
 assert.equal((await get('vendor',{id:1},handler)).rows[0].call,2);
});

test('concurrent cache callers receive isolated nested response objects',async()=>{
 const get=catalogCache();let calls=0;
 const handler=async()=>({rows:[{name:'original'}],partial:++calls===1});
 const [a,b]=await Promise.all([get('vendor',{id:1},handler),get('vendor',{id:1},handler)]);
 a.rows[0].name='mutated';
 assert.equal(b.rows[0].name,'original');assert.equal(calls,1);
});

test('diagnostics distinguish miss, coalesced, hit, expiration and bypass',async()=>{
 let clock=0,calls=0;const get=catalogCache(()=>clock), outcomes=[];
 const handler=async()=>({rows:[++calls]});
 const observe=value=>outcomes.push(value);
 await Promise.all([get('travel',{id:1},handler,observe),get('travel',{id:1},handler,observe)]);
 await get('travel',{id:1},handler,observe);
 clock=300000;
 await get('travel',{id:1},handler,observe);
 await get('ah-quote',{},handler,observe);
 assert.deepEqual(outcomes,['MISS','COALESCED','HIT','MISS','BYPASS']);
 assert.equal(calls,3);
});
test('degraded responses never produce a diagnostic hit',async()=>{
 const get=catalogCache(),outcomes=[];
 for(let i=0;i<2;i++)await get('travel',{},()=>({partial:true,rows:[1]}),v=>outcomes.push(v));
 assert.deepEqual(outcomes,['MISS','MISS']);
});
