/** Cumulative source queries. No provider calls; all positions retain their actual map context. */
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const data=JSON.parse(gunzipSync(readFileSync(new URL('../src/data/eg-world.json.gz',import.meta.url))).toString('utf8'));
import {flightNodeAllowed,flightEdges,flightConnections,findFlightJourney,buildRegionalFlightDirectory} from './flight-network.mjs';
import {flightRouteLegs} from '../src/lib/flight-routes.mjs';
import {npcCategories} from '../src/lib/atlas-categories.mjs';
export const egWorld=data;
const transit=JSON.parse(readFileSync(new URL('../src/data/transit-reference.json',import.meta.url),'utf8'));
export const transportRoutes=transit.routes;
export const departureReference=JSON.parse(readFileSync(new URL('../src/data/transport-departures.json',import.meta.url),'utf8'));
export function portalDestinations(){return [...new Map(data.trainers.flatMap(t=>t.lessons.filter(l=>/^Portal: /.test(l.name)).map(l=>[l.id,{id:l.id,name:l.name,destination:l.name.slice(8),requiredLevel:l.level,build:l.build,originKind:'mage-created',sourceUrl:data.source}]))).values()];}
const norm=v=>String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');
const zoneMatch=(a,b)=>!b||norm(a)===norm(b);
const unique=rows=>[...new Set(rows)];
const contactKey=c=>`${c.type}:${c.id}:${c.mapId??norm(c.zone)}`;
export function mergeContacts(a=[],b=[]){const result=new Map(a.map(c=>[contactKey(c),c]));for(const c of b){const old=result.get(contactKey(c));result.set(contactKey(c),old?{...c,...old,coordinates:old.coordinates??c.coordinates}:c)}return [...result.values()]}
export function mergeNpcRecords(primary=[],supplement=[]){
 const result=new Map(primary.map(n=>[`${n.id??norm(n.name)}:${norm(n.zone)}`,{...n}]));
 for(const n of supplement){const key=`${n.id??norm(n.name)}:${norm(n.zone)}`,old=result.get(key);if(!old){result.set(key,{...n});continue}const roles=unique([...(old.roles??[]),...(n.roles??[])]);const merged={...n,...old,title:old.title||n.title,roles,coordinates:old.coordinates??n.coordinates,isVendor:old.isVendor===true||old.kind==='vendor'||n.isVendor===true||roles.includes('Vendor'),hasGossip:old.hasGossip??n.hasGossip,trainingSlugs:unique([...(old.trainingSlugs??[]),...(n.trainingSlugs??[])]),trainingKind:old.trainingKind??n.trainingKind,quests:[...new Map([...(old.quests??[]),...(n.quests??[])].map(q=>[`${q.id}:${q.role}`,q])).values()],seenInForever:old.seenInForever===true||n.seenInForever===true,source:unique([old.source,n.source].filter(Boolean)).join(' · ')};merged.categories=npcCategories({...merged,services:[...(old.services??[]),...(n.services??[])]});result.set(key,merged)}
 return [...result.values()];
}
export function observedNpcs(zone='',training='all'){
 const trainerIds=new Map(data.trainers.map(t=>[t.id,t]));
 return data.npcs.filter(n=>zoneMatch(n.zone,zone)).map(n=>{const t=trainerIds.get(n.id);return {...n,kind:n.isVendor?'vendor':'quest NPC',trainingKind:t?.trainingKind,trainingSlugs:t?.trainingSlugs??[],training:t?.trainingSlugs??[],source:`EG Link · player interaction observation · ${n.build}`}}).filter(n=>training==='all'||training==='class'||training==='weapon'?training==='all'||n.trainingKind===training:n.trainingSlugs.includes(training));
}
export function observedQuests(zone=''){
 return data.quests.filter(q=>!zone||[...q.starts,...q.ends,...q.objectiveObservations.flatMap(o=>o.positions),{zone:q.catalogZone}].some(c=>zoneMatch(c.zone,zone))).map(q=>{const local=q.starts.find(c=>zoneMatch(c.zone,zone)&&c.coordinates);return {...q,zone:zone||q.starts[0]?.zone||q.ends[0]?.zone||q.catalogZone||'',coordinates:local?.coordinates??null,starterType:q.starts[0]?.type??'',source:`EG Link · ${q.observed===false?'client definition; availability unconfirmed':'observed quest interaction'} · ${q.build}`,seenInForever:q.observed!==false}});
}
export function mergeQuestRecords(primary=[],supplement=[]){
 const result=new Map(primary.map(q=>[q.id,{...q}]));for(const q of supplement){const old=result.get(q.id);if(!old){result.set(q.id,q);continue}result.set(q.id,{...q,...old,starts:mergeContacts(old.starts,q.starts),ends:mergeContacts(old.ends,q.ends),coordinates:old.coordinates??q.coordinates,side:old.side||q.side,objectives:old.objectives?.length?old.objectives:q.objectives,objectiveObservations:q.objectiveObservations,prerequisiteEvidence:q.prerequisiteEvidence,source:unique([old.source,q.source].filter(Boolean)).join(' · ')})}return [...result.values()];
}
export function observedVendor({id,zone,offset=0,standing='4'}){
 if(!Number.isSafeInteger(id)||id<1||typeof zone!=='string'||zone.length>90||!Number.isSafeInteger(offset)||offset<0||offset%30||!['1','2','3','4','5','6','7','8'].includes(String(standing)))throw Error('Invalid vendor query');
 const v=data.vendors.find(v=>v.id===id);if(!v||!v.positions.some(p=>zoneMatch(p.zone,zone)))return null;
 return {id,name:v.name,title:v.title,hasInventory:true,inventoryCount:v.items.length,offset,nextOffset:offset+30<v.items.length?offset+30:null,partial:true,reputationFaction:null,status:'observed-snapshot',standing:String(standing),items:v.items.slice(offset,offset+30).map(i=>({id:i.id,name:i.name,priceCopper:i.prices[String(standing)]??null,unitPriceCopper:i.prices[String(standing)]!=null&&i.stack?i.prices[String(standing)]/i.stack:null,stack:i.stack,limited:i.limited,stock:i.stock,costs:i.costs,seenInForever:true,source:`EG Link · price observed at standing ${standing} · ${i.priceBuilds[String(standing)]??i.build}`,observedPrices:i.prices})),source:'Efficient Games / EG Link',sourceUrl:data.source,note:'Historical observations across builds. Stock and prices may differ now. Unknown standing prices are not inferred.'};
}
export function observedGathering(profession,zone){return data.gathering.filter(g=>g.profession===profession&&zoneMatch(g.zone,zone)).map(g=>({id:null,sourceEntityId:g.id,name:g.name,type:profession==='skinning'?'creature':profession==='fishing'?'water':'node',skill:null,skillScope:'resource',creatureId:profession==='skinning'?g.id:null,products:g.products,zones:[g.zone],positions:g.positions,source:`EG Link · observed gathering cast · ${g.build}`}))}
export function flightNodes(reference=departureReference,observations=data.flights){
 const flightIdentities=new Map(reference.flightIdentities.map(n=>[n.id,n]));
 const nodes=new Map(observations.masters.map(m=>[m.node,{id:m.node,npcId:m.id,name:m.name,positions:m.locations,zone:m.locations[0]?.zone??'',coordinates:m.locations[0]?{x:m.locations[0].x,y:m.locations[0].y}:null,source:`EG Link · observed flight master · ${m.build}`} ]));
 for(const r of observations.routes)for(const id of r.hops)if(!nodes.has(id)){const positions=observations.routes.filter(v=>v.to===id).flatMap(v=>v.arrivals);nodes.set(id,{id,npcId:null,name:`Flight point #${id}`,positions,zone:positions[0]?.zone??'',coordinates:positions[0]?{x:positions[0].x,y:positions[0].y}:null,source:'EG Link · reported route point; master name unknown'})}
 for(const n of flightIdentities.values())if(!nodes.has(n.id))nodes.set(n.id,{id:n.id,npcId:null,name:`Flight point #${n.id}`,positions:[],zone:n.zone,coordinates:null,source:'OpenMap · client flight-point reference'});
 return [...nodes.values()].map(n=>({...n,continent:flightIdentities.get(n.id)?.continent??null,zone:n.zone||flightIdentities.get(n.id)?.zone||'',hub:flightIdentities.get(n.id)?.hub??null,side:flightIdentities.get(n.id)?.side??'unknown',classRestriction:flightIdentities.get(n.id)?.classRestriction??null,scope:flightIdentities.get(n.id)?.scope??'world',evidence:n.source.startsWith('OpenMap')?'client':'observed',hasObservedMaster:n.npcId!==null}));
}
let cachedFlightDirectory;
export function regionalFlightDirectory(reference=departureReference,observations=data.flights){
 if(reference!==departureReference||observations!==data.flights){const nodes=flightNodes(reference,observations),network=flightEdges({nodes,observedRoutes:observations.routes,clientPaths:reference.flightPaths});return buildRegionalFlightDirectory(nodes,network.edges)}
 if(!cachedFlightDirectory){const nodes=flightNodes(),network=flightEdges({nodes,observedRoutes:observations.routes,clientPaths:departureReference.flightPaths});cachedFlightDirectory=buildRegionalFlightDirectory(nodes,network.edges)}
 return cachedFlightDirectory;
}
export function findObservedFlightPath(routes,from,to,{standing='4',rank=0}={}){
 if(from===to)return {segments:[],hops:[from],totalCopper:0,minSeconds:0,maxSeconds:0};
 const queue=[{node:from,segments:[]}],visited=new Set([from]);
 while(queue.length){const current=queue.shift();for(const r of routes.filter(r=>r.from===current.node&&r.frequentFlierRank===rank&&flightRouteLegs(r)!==null)){if(visited.has(r.to))continue;const segments=[...current.segments,r];if(r.to===to){const times=segments.map(s=>Object.keys(s.seconds).map(Number).filter(n=>Number.isFinite(n)&&n>0));return {segments,hops:segments.flatMap((s,i)=>i?s.hops.slice(1):s.hops),totalCopper:segments.every(s=>typeof s.costs[standing]==='number')?segments.reduce((sum,s)=>sum+s.costs[standing],0):null,minSeconds:times.every(t=>t.length)?times.reduce((n,t)=>n+Math.min(...t),0):null,maxSeconds:times.every(t=>t.length)?times.reduce((n,t)=>n+Math.max(...t),0):null}}visited.add(r.to);queue.push({node:r.to,segments})}}
 return null;
}
export function travelData({from,to,standing='4',rank=0,evidence='combined',side='all',playerClass='general'}={},reference=departureReference,observations=data.flights){
 const nodes=flightNodes(reference,observations);if((from!==undefined&&!nodes.some(n=>n.id===from))||(to!==undefined&&!nodes.some(n=>n.id===to))||!['1','2','3','4','5','6','7','8'].includes(String(standing))||!Number.isInteger(rank)||rank<0||rank>20||!['combined','observed','client'].includes(evidence)||!['all','alliance','horde'].includes(side)||!['general','druid'].includes(playerClass))throw Error('Invalid travel query');
 const network=flightEdges({nodes,observedRoutes:observations.routes,clientPaths:reference.flightPaths},{side,playerClass,evidence,rank,standing:String(standing)});
 const permitted=nodes.filter(n=>flightNodeAllowed(n,{side,playerClass}));
 return {flightDirectory:regionalFlightDirectory(reference,observations),connections:from===undefined?[]:flightConnections(network.edges,from),withheldRoutes:network.withheld.filter(r=>from===undefined||r.from===from),journey:from!==undefined&&to!==undefined&&permitted.some(n=>n.id===from)&&permitted.some(n=>n.id===to)?findFlightJourney(network.edges,from,to,{side}):null,clientRouteCount:reference.flightPaths.length,flightFilters:{side,playerClass,evidence,rank,standing:String(standing)},snapshotAt:data.generatedAt,services:reference.services,transportSource:reference.source,transportRoutes,portals:observations.portals??portalDestinations(),nodes,routes:from===undefined?[]:observations.routes.filter(r=>r.from===from&&r.frequentFlierRank===rank),routeCount:observations.routes.length,path:from!==undefined&&to!==undefined?findObservedFlightPath(observations.routes,from,to,{standing:String(standing),rank}):null,teleports:observations.teleports,partial:true,unavailable:['transport-dock-coordinates','transport-schedules','fixed-portal-origin-connections'],sourceUrl:data.source};
}
export function hunterPetData({id}={}){if(id!==undefined&&(!Number.isSafeInteger(id)||id<1))throw Error('Invalid hunter pet');return {snapshotAt:data.generatedAt,beasts:data.hunterPets.beasts.filter(b=>id===undefined||b.id===id),training:data.hunterPets.training,partial:true,sourceUrl:data.source,coordinateNote:'Creature sighting / death observations, not guaranteed tame or spawn locations.'}}
