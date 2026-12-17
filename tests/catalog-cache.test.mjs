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
