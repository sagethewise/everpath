/**
 * Orders the recorded links of one direction into numbered steps, first quest first.
 * A step holds several quests when they belong to the same point of the chain, such as
 * the Alliance and Horde versions of a quest. Returns null when a link does not lead to
 * or from the selected quest, so nothing is silently left out.
 */
export function questChainStages(edges,rootId,direction){
 if(!edges.length)return null;
 const near=e=>direction==='previous'?e.toId:e.fromId,far=e=>direction==='previous'?e.fromId:e.toId;
 const links=new Map();
 for(const e of edges){if(!links.has(near(e)))links.set(near(e),new Set());links.get(near(e)).add(far(e))}
 const depth=new Map([[rootId,0]]);
 for(const id of depth.keys())for(const next of links.get(id)??[])if(!depth.has(next))depth.set(next,depth.get(id)+1);
 if(edges.some(e=>!depth.has(e.fromId)||!depth.has(e.toId)))return null;
 // A quest belongs after everything it needs, so the longest route counts. Circular records keep the shortest one.
 const longest=new Map(depth);let changed=true;
 for(let pass=0;changed&&pass<=depth.size;pass++){
  changed=false;
  for(const e of edges)if(longest.get(far(e))<longest.get(near(e))+1){longest.set(far(e),longest.get(near(e))+1);changed=true}
 }
 const place=changed?depth:longest,steps=new Map();
 for(const [id,d] of place){if(!steps.has(d))steps.set(d,[]);steps.get(d).push(id)}
 const ordered=[...steps].sort((a,b)=>direction==='previous'?b[0]-a[0]:a[0]-b[0]).map(([,ids])=>ids.sort((a,b)=>a-b));
 return ordered.map((ids,i)=>({
  ids,
  relations:i?[...new Set(edges.filter(e=>ids.includes(e.toId)&&!ids.includes(e.fromId)).map(e=>e.relation))]:[],
  choice:ids.length>1&&ids.every(id=>edges.some(e=>e.fromId===id&&e.relation==='One of these first')),
 }));
}
