import {questStep} from './quest-steps.mjs';
const validId=v=>Number.isSafeInteger(v)&&v>0&&v<=999999999;
const depth=v=>v===null||Number.isSafeInteger(v)&&v>=0&&v<=16;
const txt=v=>typeof v==='string'&&v.trim().length>0;
const count=(v,min)=>Number.isSafeInteger(v)&&v>=min;
export function parseQuestGraph(r,rootId){
 if(r?.source!=='supabase-archive'||r.rootId!==rootId||typeof r.exists!=='boolean'||typeof r.truncated!=='boolean'||r.depthLimit!==16||r.nodeLimit!==160||r.edgeLimit!==600||!Array.isArray(r.nodes)||r.nodes.length>160||!Array.isArray(r.edges)||r.edges.length>600||!count(r.nodeCount,r.nodes.length)||!count(r.edgeCount,r.edges.length)||!count(r.referenceCount,0)||!count(r.indexedCount,0))throw Error('Invalid quest graph archive');
 const nodes=new Map();
 for(const n of r.nodes){
  if(!validId(n?.id)||nodes.has(n.id)||!txt(n.name)||!['detailed','indexed','reference','not-implemented'].includes(n.status)||!depth(n.previousDepth)||!depth(n.nextDepth)||n.previousDepth===null&&n.nextDepth===null||!Array.isArray(n.classes)||n.classes.some(c=>!txt(c)))throw Error('Invalid quest graph node');
  nodes.set(n.id,n);
 }
 const root=nodes.get(rootId);
 if(r.exists?(!root||!['indexed','detailed'].includes(root.status)||root.previousDepth!==0||root.nextDepth!==0):r.nodes.length||r.edges.length)throw Error('Invalid graph root');
 if(r.referenceCount!==r.nodes.filter(n=>['reference','not-implemented'].includes(n.status)).length||r.indexedCount!==r.nodes.filter(n=>n.status==='indexed').length||!r.truncated&&(r.nodeCount!==r.nodes.length||r.edgeCount!==r.edges.length))throw Error('Invalid graph coverage');
 for(const e of r.edges){
  if(!nodes.has(e?.fromId)||!nodes.has(e?.toId)||e.fromId===e.toId||!['previous','next'].includes(e.direction)||e.reportedBy!==(e.direction==='previous'?e.toId:e.fromId)||!txt(e.relation)||e.source!==null&&typeof e.source!=='string'||nodes.get(e.reportedBy)?.[e.direction==='previous'?'previousDepth':'nextDepth']===null)throw Error('Invalid graph edge');
 }
 return r;
}
export function createQuestGraphService({rpc}){
 return async id=>{if(!validId(id))throw Error('Invalid quest ID');const graph=parseQuestGraph(await rpc('everpath_quest_chain_graph',{p_id:id}),id);return {...graph,nodes:graph.nodes.map(n=>({...n,...questStep(n.id)}))}};
}
