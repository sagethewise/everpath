import test from'node:test';import assert from'node:assert/strict';
import{buildRegionalFlightDirectory}from'../scripts/flight-network.mjs';
import{flightNodes,regionalFlightDirectory,travelData}from'../scripts/world-data.mjs';
const point=(id,continent=0,side='alliance',extra={})=>({id,continent,side,scope:'world',classRestriction:null,...extra});
const edge=(from,to,allowedSides=['alliance'],hops=[from,to])=>({from,to,allowedSides,hops});
test('all-unlocked reachability includes indirect destinations, excludes the origin and never creates a reverse edge',()=>{
 const d=buildRegionalFlightDirectory([point(1),point(2),point(3)],[edge(1,2),edge(2,3)]);
 assert.deepEqual(d.factions.alliance.find(r=>r.from===1).destinations,[2,3]);assert.deepEqual(d.factions.alliance.find(r=>r.from===3).destinations,[]);assert.equal(d.assumption,'all-flight-points-unlocked');
});
test('no direct or intermediate flight leg may cross a continent boundary',()=>{
 const d=buildRegionalFlightDirectory([point(1),point(2),point(3,1),point(4)],[edge(1,2),edge(2,3),edge(1,4,['alliance'],[1,3,4])]);
 assert.deepEqual(d.factions.alliance.find(r=>r.from===1).destinations,[2]);assert.deepEqual(d.factions.alliance.find(r=>r.from===3).destinations,[]);
});
test('shared flight points never splice Alliance and Horde regional networks',()=>{
 const nodes=[point(1,1,'alliance'),point(2,1,'both'),point(3,1,'horde')],edges=[edge(1,2),edge(2,1),edge(2,3,['horde']),edge(3,2,['horde'])];const d=buildRegionalFlightDirectory(nodes,edges);
 assert.deepEqual(d.factions.alliance.find(r=>r.from===2).destinations,[1]);assert.deepEqual(d.factions.horde.find(r=>r.from===2).destinations,[3]);assert.ok(!d.factions.alliance.some(r=>r.from===3));assert.ok(!d.factions.horde.some(r=>r.from===1));
});
test('class-only, battleground and unverified-continent points stay out of the ordinary all-unlocked case',()=>{
 const nodes=[point(1),point(2,0,'alliance',{classRestriction:'DRUID'}),point(3,30,'alliance',{scope:'battleground'}),point(4,null),point(5,0,'unknown')];
 const d=buildRegionalFlightDirectory(nodes,[edge(1,2),edge(1,3),edge(1,4),edge(1,5)]);assert.deepEqual(d.factions.alliance,[{from:1,destinations:[]}]);
});
test('actual regional destinations remain on the same continent and faction, with 65 normal canonical origins',()=>{
 const nodes=flightNodes(),lookup=new Map(nodes.map(n=>[n.id,n])),d=regionalFlightDirectory(),origins=new Set();
 for(const side of ['alliance','horde'])for(const r of d.factions[side]){origins.add(r.from);const from=lookup.get(r.from);assert.equal(from.classRestriction,null);for(const id of r.destinations){const to=lookup.get(id);assert.notEqual(id,r.from);assert.equal(to.continent,from.continent);assert.ok(to.side===side||to.side==='both');assert.equal(to.classRestriction,null)}}
 assert.equal(origins.size,65);const auberdine=d.factions.alliance.find(r=>r.from===26);assert.equal(auberdine.destinations.length,17);assert.ok(auberdine.destinations.includes(559));assert.ok(!auberdine.destinations.includes(2));assert.ok(!auberdine.destinations.includes(23));
 const ratchetA=d.factions.alliance.find(r=>r.from===80),ratchetH=d.factions.horde.find(r=>r.from===80);assert.ok(!ratchetA.destinations.includes(23));assert.ok(ratchetH.destinations.includes(23));
});
test('the existing travel API retains observations and exposes the simplified directory without additional provider calls',()=>{
 const d=travelData();assert.equal(d.flightDirectory.assumption,'all-flight-points-unlocked');assert.equal(d.services.length,13);assert.equal(d.clientRouteCount,290);assert.equal(d.nodes.length,69);assert.equal(d.routeCount,713);
});
