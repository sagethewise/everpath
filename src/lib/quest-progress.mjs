export const ACTIVE_KEY='forever:quest-progress:active:v1';
export const PROGRESS_EVENT='forever:quest-progress-changed';
const PREFIX='forever:quest-progress:v1:';
export const DEFAULT_PROFILE='named:default';
const LEGACY='everpath:journey:v1:';
const validId=id=>Number.isSafeInteger(id)&&id>0&&id<=999999999;
const states=new Set(['unknown','active','completed','not-completed']);
export function namedProfile(name){
 if(typeof name!=='string')throw Error('Invalid profile');
 const n=name.trim().normalize('NFC').toLowerCase();if(!n||n.length>64||/[\u0000-\u001f\u007f]/.test(n))throw Error('Invalid profile');return 'named:'+n;
}
export function journeyProfile(key){if(typeof key!=='string'||!key.startsWith(LEGACY)||key.length>450)throw Error('Invalid journey profile');const a=JSON.parse(key.slice(LEGACY.length));if(!Array.isArray(a)||a.length!==4||a.some(v=>typeof v!=='string'||v.length>140))throw Error('Invalid journey profile');return 'journey:'+key}
function legacyKey(profile){return profile.startsWith('journey:')?journeyProfile(profile.slice(8)).slice(8):null}
export function validProfile(profile){try{return typeof profile==='string'&&(profile.startsWith('named:')?namedProfile(profile.slice(6))===profile:profile.startsWith('journey:')&&!!legacyKey(profile))}catch{return false}}
export function profileLabel(profile){if(!validProfile(profile))return '';if(profile.startsWith('named:'))return profile.slice(6);const a=JSON.parse(legacyKey(profile).slice(LEGACY.length));return [a[3]||a[0],a[1],a[2]].filter(Boolean).join(' · ')}
export function activeProfile(storage){const p=storage.getItem(ACTIVE_KEY);return validProfile(p)?p:DEFAULT_PROFILE}
export function setActiveProfile(storage,p){if(!validProfile(p))throw Error('Invalid profile');if(storage.getItem(PREFIX+p)===null)storage.setItem(PREFIX+p,'{}');storage.setItem(ACTIVE_KEY,p)}
function parseStored(storage,p){const raw=storage.getItem(PREFIX+p);if(raw===null)return {};const o=JSON.parse(raw);if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length>10000)throw Error('Invalid saved progress');const result={};for(const [k,v] of Object.entries(o)){if(!/^[1-9]\d{0,8}$/.test(k)||!states.has(v)||v==='unknown')throw Error('Invalid saved progress');result[k]=v}return result}
function readLegacy(storage,key){const raw=storage.getItem(key);if(raw===null)return [];const xs=JSON.parse(raw);if(!Array.isArray(xs)||xs.some(x=>typeof x!=='string'))throw Error('Invalid class progress');return xs}
export function readProgress(storage,p){
 if(!validProfile(p))throw Error('Invalid progress profile');const o=parseStored(storage,p),key=legacyKey(p);
 if(key){for(const id of Object.keys(o))if(o[id]==='completed')delete o[id];for(const x of readLegacy(storage,key)){if(/^quest:[1-9]\d{0,8}$/.test(x))o[x.slice(6)]='completed'}}
 return o;
}
export function writeProgress(storage,p,id,state){
 if(!validProfile(p)||!validId(id)||!states.has(state))throw Error('Invalid progress update');
 const o=parseStored(storage,p),key=legacyKey(p);
 const legacy=key?readLegacy(storage,key):null;
 if(state==='unknown'||key&&state==='completed')delete o[id];else o[id]=state;
 if(Object.keys(o).length>10000)throw Error('Progress limit');
 // Only alter the exact quest key; never discard class ability or other character entries.
 if(key){const k='quest:'+id;const next=legacy.filter(x=>x!==k);if(state==='completed')next.push(k);storage.setItem(key,JSON.stringify(next))}
 storage.setItem(PREFIX+p,JSON.stringify(o));return readProgress(storage,p);
}
export function knownProfiles(storage){const set=new Set([DEFAULT_PROFILE,activeProfile(storage)]);for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k?.startsWith(PREFIX)){const p=k.slice(PREFIX.length);if(validProfile(p))set.add(p)}else if(k?.startsWith(LEGACY)){try{set.add(journeyProfile(k))}catch{}}}return [...set].sort()}
// Directional archive graph is a lead list, not a complete dependency graph.
export function suggestProgress(graph,progress={},character={}){
 if(!graph?.exists||!Array.isArray(graph.nodes)||!Array.isArray(graph.edges))return [];
 const status=id=>states.has(progress[id])?progress[id]:'unknown';
 const byTarget=new Map(),forward=new Map();
 for(const e of graph.edges){const map=e.direction==='previous'&&e.reportedBy===e.toId?byTarget:e.direction==='next'&&e.reportedBy===e.fromId?forward:null;if(!map)continue;const a=map.get(e.toId)??[];a.push(e);map.set(e.toId,a)}
 const rows=[];
 for(const n of graph.nodes){
  const p=status(n.id);if(!['detailed','indexed'].includes(n.status)){rows.push({id:n.id,state:'reference',reason:'reference',progress:p});continue}
  if(p==='completed'||p==='active'){rows.push({id:n.id,state:p,reason:p,progress:p});continue}
  const faction=n.side?.toLowerCase(),level=character.level;
  if(Number.isSafeInteger(level)&&level>0&&n.requiredLevel>level||['alliance','horde'].includes(faction)&&['alliance','horde'].includes(character.faction)&&faction!==character.faction){rows.push({id:n.id,state:'blocked',reason:'threshold',progress:p});continue}
  const prev=byTarget.get(n.id)??[],groups=new Map();let met=0,unknown=0,blocked=0,review=0,connection=false;
  for(const e of prev){if(e.relation==='One of these first'){const a=groups.get(e.source??'')??[];a.push(e);groups.set(e.source??'',a);continue}
   const s=status(e.fromId);if(e.relation==='Complete first'||e.relation==='Must be active'){const expected=e.relation==='Complete first'?'completed':'active';if(s===expected)met++;else if(s==='unknown')unknown++;else blocked++}else if(['Next quest','Offered after'].includes(e.relation)&&s==='completed')connection=true;else review++;
  }
  for(const g of groups.values()){if(g.some(e=>status(e.fromId)==='completed'))met++;else if(graph.truncated||g.some(e=>status(e.fromId)==='unknown'))unknown++;else blocked++}
  const linked=(forward.get(n.id)??[]).some(e=>['Next quest','Offered after','Complete first','One of these first','Must be active'].includes(e.relation)&&status(e.fromId)===(e.relation==='Must be active'?'active':'completed'));
  if(blocked)rows.push({id:n.id,state:'blocked',reason:'prerequisite',progress:p});
  else if(graph.truncated||unknown||review||n.status==='indexed')rows.push({id:n.id,state:'review',reason:graph.truncated?'partial':unknown?'unknown-prerequisite':review?'related':'indexed',progress:p});
  else if(met||linked||connection)rows.push({id:n.id,state:'lead',reason:met?'reported-match':'follow-up',progress:p});
  else rows.push({id:n.id,state:'review',reason:'no-proof',progress:p});
 }
 const order={active:0,lead:1,review:2,blocked:3,completed:4,reference:5};const byId=new Map(graph.nodes.map(n=>[n.id,n]));
 return rows.sort((a,b)=>order[a.state]-order[b.state]||(byId.get(a.id)?.previousDepth??999)-(byId.get(b.id)?.previousDepth??999)||a.id-b.id);
}
