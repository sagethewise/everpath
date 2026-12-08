import test from'node:test';import assert from'node:assert/strict';
import{flightEdges,flightConnections,findFlightJourney}from'../scripts/flight-network.mjs';
import{travelData,flightNodes,departureReference}from'../scripts/world-data.mjs';
import{createServerHandler}from'../scripts/server-handler.mjs';
const node=(id,side='both',extra={})=>({id,side,scope:'world',classRestriction:null,...extra});
const observed=(from,to,hops=[from,to],costs={'5':7},seconds={'12':1})=>({key:`${from}>${to}`,from,to,hops,costs,seconds,frequentFlierRank:0,build:'observed-build'});
const client=(from,to,baseCopper=10)=>({from,to,baseCopper,build:'client-build'});
test('eight previously empty origins receive explicit client departures while observation-only remains honest',()=>{
 for(const from of [45,66,67,32,64,65,73,52]){assert.ok(travelData({from}).connections.some(c=>c.evidenceKinds.includes('client')),String(from));assert.equal(travelData({from,evidence:'observed'}).connections.length,0);}
});
test('Auberdine separates nine direct destinations and two observed via routes without laundering incomplete evidence',()=>{
 const d=travelData({from:26,side:'alliance'});assert.equal(d.connections.filter(c=>c.direct).length,9);assert.equal(d.connections.filter(c=>!c.direct).length,2);assert.equal(d.withheldRoutes.length,1);
 const rut=d.connections.find(c=>c.to===27);assert.deepEqual(rut.hops,[26,27]);assert.deepEqual(rut.evidenceKinds,['client']);assert.equal(rut.recordedCopper,null);assert.equal(rut.minSeconds,null);assert.equal(d.routes.length,11);
});
test('a direct client edge cannot inherit prices, duration or evidence from an observed route with different intermediate stops',()=>{
 const network=flightEdges({nodes:[node(1),node(2),node(3)],observedRoutes:[observed(1,3,[1,2,3])],clientPaths:[client(1,3,30)]});
 const connection=flightConnections(network.edges,1)[0];assert.equal(connection.direct,true);assert.deepEqual(connection.evidenceKinds,['client']);assert.equal(connection.recordedCopper,null);assert.equal(connection.minSeconds,null);
 const journey=findFlightJourney(network.edges,1,3);assert.equal(journey.legs,1);assert.equal(journey.recordedCopper,null);assert.equal(journey.baseCopper,30);assert.equal(journey.minSeconds,null);
});
test('partial observations never become a complete fare or duration, and client base fare is never reputation-adjusted',()=>{
 const source={nodes:[node(1),node(2),node(3)],observedRoutes:[observed(1,2)],clientPaths:[client(1,2,10),client(2,3,20)]};
 const net=flightEdges(source,{standing:'5'}),journey=findFlightJourney(net.edges,1,3);assert.equal(journey.recordedCopper,null);assert.equal(journey.baseCopper,30);assert.equal(journey.minSeconds,null);assert.equal(journey.segments[0].sourceKind,'observed');
 const direct=findFlightJourney(net.edges,1,2);assert.equal(direct.recordedCopper,7);assert.equal(direct.baseCopper,10);assert.equal(direct.minSeconds,12);
 const other=flightEdges(source,{standing:'8'});assert.equal(findFlightJourney(other.edges,1,2).recordedCopper,null);assert.equal(findFlightJourney(other.edges,1,2).baseCopper,10);
});
test('an all-factions search cannot stitch an Alliance leg to a Horde leg through a neutral hub',()=>{
 const network=flightEdges({nodes:[node(1,'alliance'),node(2,'both'),node(3,'horde')],observedRoutes:[],clientPaths:[client(1,2),client(2,3)]});assert.equal(network.edges.length,2);assert.equal(findFlightJourney(network.edges,1,3,{side:'all'}),null);
 assert.ok(findFlightJourney(network.edges,1,2,{side:'alliance'}));assert.equal(findFlightJourney(network.edges,1,2,{side:'horde'}),null);
});
test('client direction is explicit and shortest-leg routing prefers an observed trip when the same direct leg is recorded',()=>{
 const network=flightEdges({nodes:[node(1),node(2),node(3)],observedRoutes:[observed(1,2)],clientPaths:[client(1,2),client(2,3)]});assert.equal(findFlightJourney(network.edges,3,1),null);
 const route=findFlightJourney(network.edges,1,3);assert.deepEqual(route.hops,[1,2,3]);assert.equal(route.segments[0].sourceKind,'observed');assert.equal(route.clientSegments,1);
});
test('source and rank filters preserve reference identity without inventing Frequent Flier observations',()=>{
 const source={nodes:[node(1),node(2)],observedRoutes:[observed(1,2)],clientPaths:[client(1,2)]};
 assert.equal(flightEdges(source,{rank:3,evidence:'observed'}).edges.length,0);const refs=flightEdges(source,{rank:3});assert.equal(refs.edges.length,1);assert.equal(refs.edges[0].sourceKind,'client');assert.equal(refs.edges[0].recordedCopper,null);
 assert.ok(flightEdges(source,{evidence:'client'}).edges.every(e=>e.sourceKind==='client'));
});
test('Druid-only and battleground references never silently enter general-world routes',()=>{
 assert.equal(travelData({from:62,to:27,side:'alliance'}).journey,null);assert.deepEqual(travelData({from:62,to:27,side:'alliance',playerClass:'druid'}).journey.hops,[62,27]);assert.equal(travelData({from:62,to:27,side:'horde',playerClass:'druid'}).journey,null);
 assert.deepEqual(travelData({from:63,to:22,side:'horde',playerClass:'druid'}).journey.hops,[63,22]);assert.equal(travelData({from:60,to:11,side:'horde'}).journey,null);assert.equal(travelData({from:60}).connections.length,0);
});
test('all client identities and 290 source paths retain provenance without new NPC IDs, positions or sampled times',()=>{
 const nodes=flightNodes();assert.equal(nodes.length,69);assert.equal(departureReference.flightPaths.length,290);assert.equal(new Set(departureReference.flightPaths.map(r=>`${r.from}>${r.to}`)).size,290);
 for(const id of [59,60,62,63]){const n=nodes.find(n=>n.id===id);assert.equal(n.npcId,null);assert.equal(n.coordinates,null);assert.equal(n.positions.length,0);assert.equal(n.evidence,'client');}
 const n=travelData({from:32,evidence:'client'});assert.ok(n.connections.length);assert.ok(n.connections.every(c=>c.recordedCopper===null&&c.minSeconds===null));assert.equal(n.nodes.find(n=>n.id===32).zone,'Dustwallow Marsh');
});
test('new API filter values are validated and return no secrets or external requests',async()=>{
 const origin='https://everpath.example';let calls=0;const handler=createServerHandler({env:{},fetchImpl:()=>{calls++;throw Error('Forbidden upstream')},logger:{error(){}}});
 const request=body=>new Request(origin+'/__everpath/travel',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const good=await handler(request({from:32,side:'alliance',playerClass:'general',evidence:'combined'}));assert.equal(good.status,200);assert.ok((await good.json()).connections.length);
 for(const body of [{side:'invalid'},{playerClass:'invalid'},{evidence:'invalid'}])assert.equal((await handler(request(body))).status,400);assert.equal(calls,0);
});
