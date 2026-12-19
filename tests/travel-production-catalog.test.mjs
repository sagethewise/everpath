import test from 'node:test';
import assert from 'node:assert/strict';
import {createServerHandler} from '../scripts/server-handler.mjs';
import {createServerRoutes} from '../scripts/server-routes.mjs';
import {transportDepartures} from '../src/lib/transport-departures.mjs';

const origin='https://everpath-test.example';
const request=(body={},path='/__everpath/travel',headers={})=>new Request(origin+path,{
 method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body)
});
const noProvider=async()=>{throw Error('Unexpected external provider call')};
test('production travel handler returns real bundled catalog without provider credentials',async()=>{
 const env={};
 let providerCalls=0;
 const handle=createServerHandler({env,createRoutes:()=>createServerRoutes({env,fetchImpl:async()=>{providerCalls++;return noProvider()}})});
 for(const path of ['/__everpath/travel','/api/everpath?route=travel']){
  const response=await handle(request({},path));
  assert.equal(response.status,200,await response.clone().text().then(s=>s.slice(0,250)));
  assert.match(response.headers.get('cache-control'),/no-store/);
  const data=await response.json();
  assert.ok(data.nodes.length>0,'Flight nodes missing');
  assert.ok(data.portals.length>0,'Mage portals missing');
  assert.ok(data.flightDirectory,'Regional directory missing');
  assert.ok(data.routeCount>0,'Observed flight routes missing');
  assert.equal(data.travelCatalogStorage,'bundled-fallback');
  assert.equal(data.travelObservationStorage,'bundled-fallback');
  for(const kind of ['ship','air','tram']){
   assert.ok(transportDepartures(data.services,{kind,side:'all',origin:'all'}).length>0,kind+' departures missing');
  }
  console.log('Real travel catalog:',JSON.stringify({nodes:data.nodes.length,portals:data.portals.length,services:data.services.length,observedRoutes:data.routeCount,clientRoutes:data.clientRouteCount}));
 }
 assert.equal(providerCalls,0);
 for(const side of ['alliance','horde']){
  const response=await handle(request({side,playerClass:'general'}));
  assert.equal(response.status,200);
  assert.equal((await response.json()).flightFilters.side,side);
 }
 assert.equal((await handle(request({playerClass:'druid'}))).status,200);
 assert.equal((await handle(request({rank:-1}))).status,400);
 assert.equal((await handle(request({},'/__everpath/travel',{Origin:'https://other.example'}))).status,403);
});
test('production admission permits a valid travel request and still enforces the global limit',async()=>{
 const env={VERCEL:'1',VERCEL_ENV:'preview'};
 const routes=()=>createServerRoutes({env:{},fetchImpl:noProvider});
 const allowed=createServerHandler({env,createRoutes:routes,checkGlobal:async()=>true});
 const denied=createServerHandler({env,createRoutes:routes,checkGlobal:async()=>false});
 const headers={'x-vercel-forwarded-for':'192.0.2.1'};
 assert.equal((await allowed(request({},'/__everpath/travel',headers))).status,200);
 assert.equal((await denied(request({},'/__everpath/travel',headers))).status,429);
});

import {bundledTravelObservations,createTravelObservationReader,createTravelReferenceReader,cumulativeRoutes} from '../scripts/data-completeness.mjs';
import {departureReference,egWorld,travelData} from '../scripts/world-data.mjs';
test('travel reads pinned Supabase catalog once across route filters',async()=>{
 const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-only'};
 let calls=0;
 const reader=createTravelReferenceReader({env,send:async(url,init)=>{
  calls++;assert.equal(url.pathname,'/rest/v1/rpc/everpath_travel_openmap_read');assert.equal(init.method,'POST');assert.equal(init.redirect,'error');
  return Response.json({...departureReference,flightPaths:[...departureReference.flightPaths].reverse()});
 }});
 const service=cumulativeRoutes({env,addonFlightRead:async()=>null,travelReferenceRead:reader,travelObservationRead:async()=>null}).travel;
 const a=await service({side:'alliance'}),b=await service({side:'horde'});
 assert.equal(a.travelCatalogStorage,'supabase');assert.equal(b.travelCatalogStorage,'supabase');
 assert.equal(a.clientRouteCount,290);assert.equal(a.services.length,13);assert.equal(calls,1);
 assert.equal(b.flightFilters.side,'horde');
});
test('travel rejects changed source identity or payload and uses local catalog',async()=>{
 const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-only'};
 for(const value of [null,{...departureReference,source:{...departureReference.source,build:'wrong'}},{...departureReference,flightPaths:departureReference.flightPaths.map((r,i)=>i===0?{...r,baseCopper:r.baseCopper+1}:r)}]){
  const reader=createTravelReferenceReader({env,send:async()=>Response.json(value)});
  const result=await cumulativeRoutes({env,addonFlightRead:async()=>null,travelReferenceRead:reader,travelObservationRead:async()=>null}).travel({});
  assert.equal(result.travelCatalogStorage,'bundled-fallback');assert.equal(result.clientRouteCount,290);
 }
});

const egEnv={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-only'};
const egFixture=()=>({...bundledTravelObservations(),source:{
 commit:egWorld.upstreamCommit,url:egWorld.source,license:egWorld.license,
 product:egWorld.product,generatedAt:egWorld.generatedAt,builds:egWorld.builds
}});
test('EG Link RPC preserves travel payload and order across concurrent faction filters',async()=>{
 let calls=0;
 const reader=createTravelObservationReader({env:egEnv,send:async(url,init)=>{
  calls++;assert.equal(url.pathname,'/rest/v1/rpc/everpath_travel_eg_link_read');
  assert.equal(init.method,'POST');assert.equal(init.redirect,'error');
  const f=egFixture();
  return Response.json({...f,masters:[...f.masters].reverse(),routes:[...f.routes].reverse(),portals:[...f.portals].reverse(),teleports:[...f.teleports].reverse()});
 }});
 const service=cumulativeRoutes({env:egEnv,addonFlightRead:async()=>null,travelReferenceRead:async()=>departureReference,travelObservationRead:reader}).travel;
 const from=egWorld.flights.routes[0].from;
 const queries=[{side:'alliance',from},{side:'horde'},{evidence:'observed',from},{evidence:'client',playerClass:'druid'}];
 const results=await Promise.all(queries.map(q=>service(q)));
 assert.equal(calls,1);
 for(const [i,result] of results.entries()){
  const {travelCatalogStorage,travelObservationStorage,...payload}=result;
  assert.equal(travelCatalogStorage,'supabase');assert.equal(travelObservationStorage,'supabase');
  assert.equal(payload.routeCount,713);assert.equal(payload.portals.length,4);assert.equal(payload.teleports.length,4);
  assert.deepEqual(payload,travelData(queries[i]));
 }
});
test('EG Link rejects mismatched identity, missing, duplicate or altered observations independently of OpenMap',async()=>{
 const f=egFixture();
 const invalid=[null,{...f,source:{...f.source,commit:'wrong'}},{...f,routes:f.routes.slice(1)},
  {...f,masters:[...f.masters.slice(1),f.masters[1]]},
  {...f,routes:f.routes.map((v,i)=>i===0?{...v,from:-1}:v)},
  {...f,portals:[]},{...f,teleports:[]}];
 for(const value of invalid){
  const reader=createTravelObservationReader({env:egEnv,send:async()=>Response.json(value)});
  const {travelCatalogStorage,travelObservationStorage,...payload}=await cumulativeRoutes({env:egEnv,addonFlightRead:async()=>null,travelReferenceRead:async()=>departureReference,travelObservationRead:reader}).travel({});
  assert.equal(travelCatalogStorage,'supabase');assert.equal(travelObservationStorage,'bundled-fallback');
  assert.deepEqual(payload,travelData({}));
 }
});
test('EG Link remains available if OpenMap fails',async()=>{
 const reader=createTravelObservationReader({env:egEnv,send:async()=>Response.json(egFixture())});
 const {travelCatalogStorage,travelObservationStorage,...payload}=await cumulativeRoutes({env:egEnv,addonFlightRead:async()=>null,travelReferenceRead:async()=>null,travelObservationRead:reader}).travel({});
 assert.equal(travelCatalogStorage,'bundled-fallback');assert.equal(travelObservationStorage,'supabase');
 assert.deepEqual(payload,travelData({}));
});
test('EG Link retries after a short failure cache and refreshes successful results after five minutes',async()=>{
 let now=1000,calls=0;
 const reader=createTravelObservationReader({env:egEnv,now:()=>now,send:async()=>{
  calls++;if(calls===1)throw Error('Network unavailable');
  return Response.json(egFixture());
 }});
 assert.equal(await reader(),null);
 now+=14999;assert.equal(await reader(),null);assert.equal(calls,1);
 now++;assert.ok(await reader());assert.equal(calls,2);
 now+=299999;assert.ok(await reader());assert.equal(calls,2);
 now++;assert.ok(await reader());assert.equal(calls,3);
});
test('EG Link avoids external calls without credentials or with unsafe URL and rejects malformed HTTP responses',async()=>{
 for(const env of [{},{SUPABASE_URL:egEnv.SUPABASE_URL},{...egEnv,SUPABASE_URL:'http://example.supabase.co'},{...egEnv,SUPABASE_URL:'https://user@example.supabase.co'}]){
  let calls=0;
  const reader=createTravelObservationReader({env,send:async()=>{calls++;return Response.json(egFixture())}});
  assert.equal(await reader(),null);assert.equal(calls,0);
 }
 for(const makeResponse of [()=>new Response('unavailable',{status:503}),()=>new Response('not json'),()=>new Response('x'.repeat(1000001))]){
  const reader=createTravelObservationReader({env:egEnv,send:async()=>makeResponse()});
  assert.equal(await reader(),null);
 }
});

import {resolveAddonFlightEvidence,createAddonFlightSnapshotReader} from '../scripts/data-completeness.mjs';
test('addon flight evidence validates exact identity, build and directed contiguous legs without changing catalog',async()=>{
 const master=egWorld.flights.masters.find(m=>departureReference.flightIdentities.some(n=>n.id===m.node));
 const target=departureReference.flightIdentities.find(n=>n.id!==master.node).id;
 const row={nodeId:master.node,npcId:master.id,npcName:master.name,zone:'Observed zone',build:'71346',observedAt:1797094784,faction:'Alliance',destinations:[{nodeId:target,connection:'direct',costCopper:0,legs:[{fromNodeId:master.node,toNodeId:target}]}]};
 const rows=[row,{...row,observedAt:row.observedAt-1},{...row,npcId:99999999},{...row,build:'00000'},{...row,nodeId:-1}];
 const result=resolveAddonFlightEvidence(rows,departureReference,egWorld.flights);
 assert.equal(result.length,1);assert.equal(result[0].destinations[0].observedCostCopper,0);assert.equal(result[0].priceBasis,'observed-character-only');
 const invalid={...row,destinations:[{...row.destinations[0],legs:[{fromNodeId:target,toNodeId:master.node}]}]};
 assert.equal(resolveAddonFlightEvidence([invalid],departureReference,egWorld.flights)[0].destinations.length,0);
 const {addonFlightSnapshots,travelCatalogStorage,travelObservationStorage,...payload}=await cumulativeRoutes({env:{},addonFlightRead:async()=>rows}).travel({});
 assert.deepEqual(payload,travelData({}));assert.equal(addonFlightSnapshots.records.length,1);
});
test('addon flight reader shares concurrent requests and fails closed without credentials',async()=>{
 let calls=0;
 const read=createAddonFlightSnapshotReader({env:egEnv,send:async(url,init)=>{calls++;assert.equal(url.pathname,'/rest/v1/rpc/everpath_addon_flight_snapshots_read');assert.equal(init.redirect,'error');return Response.json([])}});
 assert.deepEqual(await Promise.all([read(),read()]),[[],[]]);assert.equal(calls,1);
 assert.equal(await createAddonFlightSnapshotReader({env:{},send:async()=>{throw Error('unexpected')}})(),null);
});
