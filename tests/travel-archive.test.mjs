import test from 'node:test';
import assert from 'node:assert/strict';
import {createTravelArchive} from '../scripts/travel-archive.mjs';
import {departureReference,egWorld,portalDestinations,travelData} from '../scripts/world-data.mjs';
const env={SUPABASE_SECRET_KEY:'test-key',SUPABASE_URL:'https://sabqnocmojsvqchufplj.supabase.co'};
const eg={...egWorld.flights,portals:portalDestinations(),source:{url:egWorld.source,generatedAt:egWorld.generatedAt}};
const response=v=>new Response(JSON.stringify(v));
test('DB travel preserves local flight semantics and caches both RPCs',async()=>{
 let calls=0;const archive=createTravelArchive({env,fetchImpl:async url=>{calls++;return response(url.endsWith('openmap_read')?departureReference:eg)}});
 const input={from:2,side:'alliance'},[a,b]=await Promise.all([archive.read(input),archive.read(input)]);
 assert.equal(calls,2);assert.deepEqual(a,b);
 const {sourceStatus,...payload}=a;assert.deepEqual(payload,travelData(input));assert.equal(sourceStatus.supabase,'available');
});
test('partial or malformed database source falls back without dropping other records',async()=>{
 const archive=createTravelArchive({env,fetchImpl:async url=>response(url.endsWith('openmap_read')?{flightPaths:[]}:eg)});
 const r=await archive.read({});assert.equal(r.sourceStatus.openMap,'local-snapshot');assert.equal(r.sourceStatus.egLink,'supabase-archive');assert.equal(r.nodes.length,69);
});
test('missing credentials do not trigger network',async()=>{
 const archive=createTravelArchive({env:{},fetchImpl:async()=>{throw Error('unexpected call')}});
 assert.equal((await archive.read({})).sourceStatus.supabase,'not-configured');
});
