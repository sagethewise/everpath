import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';
import{transportDepartures,transportOrigins}from'../src/lib/transport-departures.mjs';
import{departureReference,flightNodes,travelData}from'../scripts/world-data.mjs';
const services=departureReference.services;
test('Auberdine exposes three distinct Alliance boarding choices without a duplicated legacy boat',()=>{
 const rows=transportDepartures(services,{origin:'auberdine',side:'alliance'});
 assert.equal(rows.length,3);assert.deepEqual(rows.map(r=>r.next.id).sort(),['menethil','ruttheran','stormwind']);assert.equal(new Set(rows.map(r=>r.boarding.landmark)).size,3);
 assert.ok(rows.every(r=>!r.serviceId.includes('legacy')));
});
test('Menethil identifies north and south piers and distinguishes next stop from staying aboard',()=>{
 const rows=transportDepartures(services,{origin:'menethil',side:'alliance'});assert.equal(rows.length,2);
 const loop=rows.find(r=>r.next.id==='southshore'),theramore=rows.find(r=>r.next.id==='theramore');
 assert.equal(loop.boarding.landmark,'north-pier');assert.deepEqual(loop.continuations.map(s=>s.id),['auberdine']);assert.equal(theramore.boarding.landmark,'south-pier');assert.equal(theramore.continuations.length,0);
 const back=transportDepartures(services,{origin:'auberdine',side:'alliance'}).find(r=>r.serviceId===loop.serviceId);assert.equal(back.next.id,'menethil');assert.deepEqual(back.continuations.map(s=>s.id),['southshore']);
});
test('same-vehicle continuation never invents a reverse leg or crosses between services',()=>{
 const stops=['a','b','c'].map(id=>({id,name:id,zone:id}));const oneWay={id:'test',kind:'ship',side:'both',stops,legs:[{from:'a',to:'b'},{from:'b',to:'c'}],boarding:{},cyclic:false,availability:'client-reference',vehicleName:null};
 assert.equal(transportDepartures([oneWay],{origin:'c'}).length,0);assert.deepEqual(transportDepartures([oneWay],{origin:'a'})[0].sequence.map(s=>s.id),['a','b','c']);
 assert.equal(transportDepartures([oneWay],{origin:'b'})[0].continuations.length,0);
});
test('origin and destination filtering preserves neutral and unknown access while excluding the opposite faction',()=>{
 assert.equal(transportDepartures(services,{origin:'auberdine',side:'horde'}).length,0);
 assert.equal(transportDepartures(services,{origin:'ratchet',side:'alliance'}).length,1);
 assert.equal(transportDepartures(services,{kind:'air',origin:'dalaran',side:'alliance'}).length,1);
 const filtered=transportDepartures(services,{origin:'auberdine',side:'alliance',destination:'Southshore'});assert.equal(filtered.length,1);assert.equal(filtered[0].next.id,'menethil');
 assert.ok(transportOrigins(services,{side:'alliance'}).some(o=>o.id==='steamwheedle'));
});
test('Stormwind uses one connected Forever ship service and does not guess a pier or add Retail destinations',()=>{
 const rows=transportDepartures(services,{origin:'stormwind',side:'alliance'});assert.equal(rows.length,1);assert.equal(rows[0].next.id,'auberdine');assert.equal(rows[0].boarding.landmark,'unconfirmed');
 assert.ok(!rows.some(r=>/Northrend|Borean|Draenor|Kul Tiras/.test(r.next.name)));
});
test('licensed transport source receipts and every explicit departure remain available server-side',()=>{
 const value=travelData();assert.equal(value.services.length,13);assert.equal(value.services.flatMap(s=>s.legs).length,27);
 assert.equal(value.transportRoutes.length,14);assert.ok(value.transportRoutes.find(s=>s.availability==='legacy-unconfirmed'));
 assert.equal(value.transportSource.commit,'17eda84a171a0a95f8f45e20aaaa919d231396e3');assert.match(value.transportSource.licenseText,/Copyright \(c\) 2026 OpenMap contributors/);
 for(const service of value.services)for(const leg of service.legs){assert.ok(service.stops.some(s=>s.id===leg.from));assert.ok(service.stops.some(s=>s.id===leg.to));}
});
test('flight labels join exact taxi-node IDs without manufacturing an NPC identity',()=>{
 const nodes=flightNodes(),darkshore=nodes.find(n=>n.id===26),theramore=nodes.find(n=>n.id===32);
 assert.equal(darkshore.hub,'Auberdine');assert.equal(darkshore.npcId,3841);assert.equal(darkshore.side,'alliance');
 assert.equal(theramore.hub,'Theramore');assert.equal(theramore.npcId,null);assert.equal(nodes.length,69);
 const nighthaven=nodes.find(n=>n.hub==='Nighthaven');if(nighthaven)assert.equal(nighthaven.classRestriction,'DRUID');
});
