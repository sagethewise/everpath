import {test} from 'node:test';import assert from 'node:assert/strict';
import {createVendorService} from '../scripts/zone-npcs.mjs';
test('vendor archive works without upstream API credentials and preserves identity',async()=>{
 const get=createVendorService({env:{},archiveReader:async path=>{assert.equal(path,'vendors/3518');return {data:{id:3518,name:'Thomas Miller',zone:'Stormwind City',sells:[{itemId:4540,name:'Bread',price:25,stack:5}]}}},fetchImpl:async()=>{throw Error('unexpected provider call')}});
 const a=await get({id:3518,zone:'Stormwind City'});assert.equal(a.sourceStatus,'supabase-provider-archive');assert.equal(a.items[0].id,4540);await assert.rejects(get({id:3518,zone:'Durotar'}),/zone mismatch/);
});
test('archive miss without upstream credentials fails honestly',async()=>{const get=createVendorService({env:{},archiveReader:async()=>null});await assert.rejects(get({id:1,zone:'Durotar'}),/API_KEY/);});
import {createDetailClient} from '../scripts/atlas-details.mjs';
test('trainer detail page reads exact archived request before API key or budget check',async()=>{
 const get=createDetailClient({env:{},archiveReader:async(path,params)=>{assert.equal(path,'professions/alchemy');assert.deepEqual(params,{limit:100,offset:0});return {data:{recipes:[]}}},fetchImpl:async()=>{throw Error('unexpected provider call')}});
 assert.deepEqual(await get('professions/alchemy',{limit:100,offset:0}),{data:{recipes:[]}});
});
