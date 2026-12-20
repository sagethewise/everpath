import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeClassSpellDetails,readClassSpellDetails} from '../src/lib/catalogue.ts';
const spell=(id,other={})=>({spell_id:id,detail_status:'matched',relation_kinds:['ability'],class_required_level:12,icon:'https://foreverdb.net/icons/123.webp',...other});
test('class spell enrichment uses exact ID and class relation, never adds records or guesses levels',()=>{
 const records=[{id:1,kind:'ability',level:5},{id:2,kind:'talent'},{id:3,kind:'ability'},{id:4,kind:'ability'}];
 const result=mergeClassSpellDetails(records,[spell(1),spell(2),spell(3,{detail_status:'pending'}),spell(4),spell(100)]);
 assert.equal(result.length,4);assert.equal(result[0].level,5);assert.equal(result[1].icon,undefined);assert.equal(result[2].level,undefined);assert.equal(result[3].level,12);
});
test('class catalogue uses keyset paging and no provider calls',async()=>{
 const old=globalThis.fetch;const calls=[];
 globalThis.fetch=async(url,options)=>{calls.push([url,JSON.parse(options.body)]);const first=calls.length===1;return new Response(JSON.stringify({source:'supabase-archive',rows:first?Array.from({length:100},(_,i)=>spell(i+1)):[spell(101)],nextAfter:first?100:101}));};
 try{const rows=await readClassSpellDetails('rogue');assert.equal(rows.length,101);assert.deepEqual(calls.map(c=>c[1].after),[0,100]);assert(calls.every(c=>c[0]==='/__everpath/spell-catalogue'&&c[1].class==='rogue'))}finally{globalThis.fetch=old}
});
