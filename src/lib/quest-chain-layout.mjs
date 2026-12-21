// A timeline is valid only for one connected, unbranched, acyclic set of
// recorded edges. Alternatives and conflicting evidence remain explicit links.
export function linearQuestChain(edges,rootId,direction){
 if(!edges.length||edges.some(e=>e.relation==='One of these first'))return null;
 const incoming=new Map(),outgoing=new Map();
 for(const e of edges){
  if(e.fromId===e.toId||incoming.has(e.toId)||outgoing.has(e.fromId))return null;
  incoming.set(e.toId,e);outgoing.set(e.fromId,e);
 }
 const result=[],seen=new Set([rootId]);let cursor=rootId;
 const lookup=direction==='previous'?incoming:outgoing;
 while(lookup.has(cursor)){
  const e=lookup.get(cursor);const next=direction==='previous'?e.fromId:e.toId;
  if(seen.has(next))return null;
  seen.add(next);result.push(e);cursor=next;
 }
 if(result.length!==edges.length)return null;
 return direction==='previous'?result.reverse():result;
}
