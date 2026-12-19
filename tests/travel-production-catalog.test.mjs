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

import {createTravelReferenceReader,cumulativeRoutes} from '../scripts/data-completeness.mjs';
import {departureReference} from '../scripts/world-data.mjs';
test('travel reads pinned Supabase catalog once across route filters',async()=>{
 const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-only'};
 let calls=0;
 const reader=createTravelReferenceReader({env,send:async(url,init)=>{
  calls++;assert.equal(url.pathname,'/rest/v1/rpc/everpath_travel_openmap_read');assert.equal(init.method,'POST');assert.equal(init.redirect,'error');
  return Response.json({...departureReference,flightPaths:[...departureReference.flightPaths].reverse()});
 }});
 const service=cumulativeRoutes({env,travelReferenceRead:reader}).travel;
 const a=await service({side:'alliance'}),b=await service({side:'horde'});
 assert.equal(a.travelCatalogStorage,'supabase');assert.equal(b.travelCatalogStorage,'supabase');
 assert.equal(a.clientRouteCount,290);assert.equal(a.services.length,13);assert.equal(calls,1);
 assert.equal(b.flightFilters.side,'horde');
});
test('travel rejects changed source identity or payload and uses local catalog',async()=>{
 const env={SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-only'};
 for(const value of [null,{...departureReference,source:{...departureReference.source,build:'wrong'}},{...departureReference,flightPaths:departureReference.flightPaths.map((r,i)=>i===0?{...r,baseCopper:r.baseCopper+1}:r)}]){
  const reader=createTravelReferenceReader({env,send:async()=>Response.json(value)});
  const result=await cumulativeRoutes({env,travelReferenceRead:reader}).travel({});
  assert.equal(result.travelCatalogStorage,'bundled-fallback');assert.equal(result.clientRouteCount,290);
 }
});
