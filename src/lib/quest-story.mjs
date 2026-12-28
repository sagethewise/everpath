import {questChainStages} from './quest-chain-layout.mjs';

const nameless=/^Quest #\d+$/;
const rival={Alliance:'Horde',Horde:'Alliance'};

/** One faction's chain as numbered steps; quests of the same name at the same step are versions of one entry. */
function track(graph,side){
 const nodes=new Map(graph.nodes.map(n=>[n.id,n])),root=nodes.get(graph.rootId),heroClass=root.heroClass;
 const allowed=id=>{const n=nodes.get(id);return id===graph.rootId||Boolean(n)&&!nameless.test(n.name)&&(!side||n.side!==rival[side])&&!(heroClass&&n.heroClass&&n.heroClass!==heroClass)};
 const steps=direction=>{
  const edges=graph.edges.filter(e=>e.direction===direction&&allowed(e.fromId)&&allowed(e.toId));
  const near=e=>direction==='previous'?e.toId:e.fromId,far=e=>direction==='previous'?e.fromId:e.toId,reached=new Set([graph.rootId]);
  for(const id of reached)for(const e of edges)if(near(e)===id)reached.add(far(e));
  return (questChainStages(edges.filter(e=>reached.has(near(e))),graph.rootId,direction)??[]).filter(s=>!s.ids.includes(graph.rootId)).map(s=>{
   const byName=new Map();
   for(const id of s.ids){const n=nodes.get(id);if(!byName.has(n.name))byName.set(n.name,[]);byName.get(n.name).push(n)}
   return {choice:s.choice&&byName.size>1,quests:[...byName.values()]};
  });
 };
 return {side,before:steps('previous'),after:steps('next')};
}

/**
 * The chain around a quest the way a player meets it. A quest of one faction or class shows only that
 * faction's and class's steps. A quest for both gets one track per faction where the two differ.
 */
export function questStory(graph){
 const root=graph.nodes.find(n=>n.id===graph.rootId),own=rival[root.side]?root.side:null;
 const tracks=own?[track(graph,own)]:[track(graph,'Alliance'),track(graph,'Horde')];
 const ids=t=>JSON.stringify([t.before,t.after].map(list=>list.map(s=>s.quests.map(v=>v.map(n=>n.id)))));
 const shown=own?tracks:ids(tracks[0])===ids(tracks[1])?[{...tracks[0],side:null}]:tracks.filter(t=>t.before.length+t.after.length>0);
 // The archive follows a chain for a limited number of steps in each direction.
 const cut=key=>graph.truncated&&graph.nodes.some(n=>n[key]===graph.depthLimit);
 return {tracks:shown.filter(t=>t.before.length+t.after.length>0),earlier:cut('previousDepth'),later:cut('nextDepth')};
}
