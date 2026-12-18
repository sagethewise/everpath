import test from 'node:test';
import assert from 'node:assert/strict';
import {archiveFreshness} from '../scripts/archive-freshness.mjs';
test('missing headers never break existing provider adapters',()=>{assert.equal(archiveFreshness({ok:true}),null);assert.equal(archiveFreshness(new Response()),null)});
test('only recognised archive source and valid original timestamp are retained',()=>{
 const fetchedAt='2026-12-17T12:00:00Z';
 for(const source of ['foreverdb-archive','foreverdb-archive-stale'])assert.deepEqual(archiveFreshness(new Response(null,{headers:{'X-Everpath-Source':source,'X-Everpath-Fetched-At':fetchedAt}})),{source,fetchedAt});
 assert.equal(archiveFreshness(new Response(null,{headers:{'X-Everpath-Source':'unknown','X-Everpath-Fetched-At':fetchedAt}})),null);
 assert.equal(archiveFreshness(new Response(null,{headers:{'X-Everpath-Source':'foreverdb-archive','X-Everpath-Fetched-At':'invalid'}})),null);
});
