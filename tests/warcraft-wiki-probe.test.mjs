import test from 'node:test';
import assert from 'node:assert/strict';
import {probeWiki} from '../scripts/probe-warcraft-wiki.mjs';
const json=x=>new Response(JSON.stringify(x),{headers:{'content-type':'application/json'}});
test('pins parse to exact Forever revision; never publishes',async()=>{
 let calls=0;
 const result=await probeWiki({fetchImpl:async(url,options)=>{calls++;assert.match(options.headers['User-Agent'],/EverpathDataPilot/);if(calls===1)return json({query:{pages:[{title:'Druid abilities (Forever)',revisions:[{revid:123,timestamp:'2026-12-10T00:00:00Z'}]}]}});assert.equal(url.searchParams.get('oldid'),'123');return json({parse:{title:'Druid abilities (Forever)',revid:123,sections:[{index:'1',line:'Abilities',level:'2'}]}})}});
 assert.equal(result.status,'metadata-verified');assert.equal(result.publishable,false);assert.equal(calls,2);
});
test('429 stops immediately',async()=>{let calls=0;const r=await probeWiki({fetchImpl:async()=>{calls++;return new Response('',{status:429,headers:{'retry-after':'10'}})}});assert.equal(calls,1);assert.equal(r.httpStatus,429);assert.equal(r.retryAfter,'10');assert.equal(r.publishable,false)});
test('rejects Classic redirect',async()=>{const r=await probeWiki({fetchImpl:async()=>json({query:{pages:[{title:'Druid abilities (Classic)',revisions:[{revid:12}]}]}})});assert.equal(r.status,'blocked-or-unverified')});
