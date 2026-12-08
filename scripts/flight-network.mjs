/** Combine exact directed client paths and observed trips without borrowing evidence or prices. */
import {flightRouteLegs}from'../src/lib/flight-routes.mjs';
const sides=['alliance','horde'];
const numeric=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
export function flightNodeAllowed(node,{side='all',playerClass='general'}={}){
 return !!node&&node.scope!=='battleground'&&(!node.classRestriction||node.classRestriction.toLowerCase()===playerClass)&&(side==='all'||!node.side||node.side==='unknown'||node.side==='both'||node.side===side);
}
export function flightEdges({nodes,observedRoutes,clientPaths},{side='all',playerClass='general',evidence='combined',rank=0,standing='4'}={}){
 const lookup=new Map(nodes.map(n=>[n.id,n])),client=new Map(clientPaths.map(r=>[`${r.from}>${r.to}`,r]));
 const accessible=hops=>hops.every(id=>flightNodeAllowed(lookup.get(id),{side,playerClass}));
 const permittedSides=hops=>sides.filter(s=>hops.every(id=>{const n=lookup.get(id);return !n.side||n.side==='unknown'||n.side==='both'||n.side===s}));
 const edges=[],withheld=[];
 if(evidence!=='client')for(const r of observedRoutes.filter(r=>r.frequentFlierRank===rank)){
  if(flightRouteLegs(r)===null||!r.hops.every(Number.isSafeInteger)){withheld.push(r);continue}
  if(!accessible(r.hops))continue;const allowedSides=permittedSides(r.hops);if(!allowedSides.length)continue;
  const times=Object.keys(r.seconds??{}).map(Number).filter(n=>Number.isFinite(n)&&n>0),base=r.hops.length===2?client.get(`${r.from}>${r.to}`)?.baseCopper:null;
  edges.push({key:r.key,from:r.from,to:r.to,hops:r.hops,sourceKind:'observed',build:r.build,recordedCopper:numeric(r.costs?.[standing]),baseCopper:numeric(base),minSeconds:times.length?Math.min(...times):null,maxSeconds:times.length?Math.max(...times):null,allowedSides,accessUnconfirmed:r.hops.some(id=>!lookup.get(id).side||lookup.get(id).side==='unknown')});
 }
 if(evidence!=='observed')for(const r of clientPaths){const hops=[r.from,r.to];if(!accessible(hops))continue;const allowedSides=permittedSides(hops);if(!allowedSides.length)continue;edges.push({key:`client:${r.from}>${r.to}`,from:r.from,to:r.to,hops,sourceKind:'client',build:r.build,recordedCopper:null,baseCopper:numeric(r.baseCopper),minSeconds:null,maxSeconds:null,allowedSides,accessUnconfirmed:hops.some(id=>!lookup.get(id).side||lookup.get(id).side==='unknown')})}
 return {edges,withheld};
}
const preference=(a,b)=>(a.hops.length-b.hops.length)||(Number(a.sourceKind==='client')-Number(b.sourceKind==='client'))||a.key.localeCompare(b.key);
export function flightConnections(edges,from){
 const groups=new Map();for(const e of edges.filter(e=>e.from===from)){if(!groups.has(e.to))groups.set(e.to,[]);groups.get(e.to).push(e)}
 return [...groups].map(([to,rows])=>{const candidates=[...rows].sort(preference),route=candidates[0];return {to,direct:route.hops.length===2,hops:route.hops,evidenceKinds:[...new Set(rows.filter(r=>r.hops.join('>')===route.hops.join('>')).map(r=>r.sourceKind))].sort(),recordedCopper:route.recordedCopper,baseCopper:route.baseCopper,minSeconds:route.minSeconds,maxSeconds:route.maxSeconds,build:route.build,accessUnconfirmed:route.accessUnconfirmed}}).sort((a,b)=>Number(b.direct)-Number(a.direct)||a.to-b.to);
}
const score=p=>[p.legs,p.clientSegments,p.segments.length];
const compare=(a,b)=>{const x=score(a),y=score(b);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]};
export function findFlightJourney(edges,from,to,{side='all'}={}){
 const candidates=[];
 for(const faction of side==='all'?sides:[side]){
  const queue=[{node:from,segments:[],legs:0,clientSegments:0}],best=new Map();
  while(queue.length){queue.sort(compare);const current=queue.shift(),prior=best.get(current.node);if(prior&&compare(prior,current)<=0)continue;best.set(current.node,current);
   if(current.node===to){const segments=current.segments,hops=segments.length?segments.flatMap((s,i)=>i?s.hops.slice(1):s.hops):[from];candidates.push({...current,faction,hops,recordedCopper:segments.every(s=>s.recordedCopper!==null)?segments.reduce((n,s)=>n+s.recordedCopper,0):null,baseCopper:segments.every(s=>s.baseCopper!==null)?segments.reduce((n,s)=>n+s.baseCopper,0):null,minSeconds:segments.every(s=>s.minSeconds!==null)?segments.reduce((n,s)=>n+s.minSeconds,0):null,maxSeconds:segments.every(s=>s.maxSeconds!==null)?segments.reduce((n,s)=>n+s.maxSeconds,0):null,evidenceKinds:[...new Set(segments.map(s=>s.sourceKind))].sort(),accessUnconfirmed:segments.some(s=>s.accessUnconfirmed)});break}
   for(const edge of edges.filter(e=>e.from===current.node&&e.allowedSides.includes(faction)))queue.push({node:edge.to,segments:[...current.segments,edge],legs:current.legs+edge.hops.length-1,clientSegments:current.clientSegments+Number(edge.sourceKind==='client')});
  }
 }
 return candidates.sort(compare)[0]??null;
}

/** Reachability for the ordinary flight network, with all learned points assumed open. */
export function buildRegionalFlightDirectory(nodes,edges){
 const catalog=new Map(nodes.map(n=>[n.id,n])),factions={alliance:[],horde:[]};
 for(const side of sides){
  const allowed=new Set(nodes.filter(n=>n.scope!=='battleground'&&!n.classRestriction&&[0,1].includes(n.continent)&&(n.side===side||n.side==='both')).map(n=>n.id));
  const adjacency=new Map();
  for(const e of edges){const continent=catalog.get(e.from)?.continent;
   if(!e.allowedSides.includes(side)||!e.hops.every(id=>allowed.has(id)&&catalog.get(id)?.continent===continent))continue;
   if(!adjacency.has(e.from))adjacency.set(e.from,new Set());adjacency.get(e.from).add(e.to);
  }
  for(const from of allowed){const reached=new Set([from]),queue=[from];while(queue.length){for(const to of adjacency.get(queue.shift())??[]){if(reached.has(to))continue;reached.add(to);queue.push(to)}}
   factions[side].push({from,destinations:[...reached].filter(id=>id!==from).sort((a,b)=>a-b)});
  }
 }
 return {assumption:'all-flight-points-unlocked',factions};
}
