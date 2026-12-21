import {validProfile,readProgress,writeProgress,profileLabel,knownProfiles,setActiveProfile} from './quest-progress.mjs';
const SKILLS='forever:character-skills:v1:';
const LEGACY_SKILLS='everpath:profession-skills:v1';
const questStates=new Set(['active','completed','not-completed']);
const idPattern=/^[1-9]\d{0,8}$/;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function skills(v){if(!object(v)||Object.keys(v).length>100)throw Error('Invalid profession skills');const result={};for(const [k,n] of Object.entries(v)){if(!idPattern.test(k)||!Number.isInteger(n)||n<1||n>999)throw Error('Invalid profession skill');result[k]=n}return result}
function questStatesRecord(v){if(!object(v)||Object.keys(v).length>10000)throw Error('Invalid quest records');const result={};for(const [k,s] of Object.entries(v)){if(!idPattern.test(k)||!questStates.has(s))throw Error('Invalid quest record');result[k]=s}return result}
function abilityKey(v){if(typeof v!=='string'||v.length>500||!v.startsWith('ability:'))return false;try{const a=JSON.parse(v.slice(8));return Array.isArray(a)&&a.length===4&&typeof a[0]==='string'&&typeof a[1]==='string'&&a.slice(2).every(n=>n===null||Number.isInteger(n)&&n>=0&&n<=999)}catch{return false}}
function abilities(v){if(!Array.isArray(v)||v.length>2000||!v.every(abilityKey))throw Error('Invalid class records');return [...new Set(v)]}
function checkProfile(p){if(!validProfile(p))throw Error('Invalid character profile');return p}
export function readSkills(storage,p){return skills(JSON.parse(storage.getItem(SKILLS+checkProfile(p))??'{}'))}
export function readLegacySkills(storage){return skills(JSON.parse(storage.getItem(LEGACY_SKILLS)??'{}'))}
export function writeSkill(storage,p,id,n){const next=skills({...readSkills(storage,p),[id]:n});storage.setItem(SKILLS+p,JSON.stringify(next));return next}
export function readAbilities(storage,p){checkProfile(p);if(!p.startsWith('journey:'))return [];const v=JSON.parse(storage.getItem(p.slice(8))??'[]');if(!Array.isArray(v)||v.some(x=>typeof x!=='string'))throw Error('Invalid class progress');return abilities(v.filter(abilityKey))}
export function snapshot(storage,p){return validateSnapshot({version:1,profile:p,quests:readProgress(storage,p),skills:readSkills(storage,p),abilities:readAbilities(storage,p)})}
export function validateSnapshot(v){if(!object(v)||v.version!==1||Object.keys(v).sort().join(',')!=='abilities,profile,quests,skills,version')throw Error('Unsupported snapshot');const p=checkProfile(v.profile),a=abilities(v.abilities);if(a.length&&!p.startsWith('journey:'))throw Error('Unbound class progress');return {version:1,profile:p,quests:questStatesRecord(v.quests),skills:skills(v.skills),abilities:a}}
export function parseSnapshot(raw){if(typeof raw!=='string'||raw.length>1500000)throw Error('Snapshot limit');return validateSnapshot(JSON.parse(raw))}
export function previewMerge(storage,raw){const incoming=validateSnapshot(raw),local=snapshot(storage,incoming.profile);let additions=0,conflicts=0;for(const field of ['quests','skills'])for(const [key,value] of Object.entries(incoming[field])){if(local[field][key]===undefined)additions++;else if(local[field][key]!==value)conflicts++}additions+=incoming.abilities.filter(a=>!local.abilities.includes(a)).length;return {profile:incoming.profile,label:profileLabel(incoming.profile),additions,conflicts,exists:knownProfiles(storage).includes(incoming.profile)}}
export function mergeSnapshot(storage,raw){const incoming=validateSnapshot(raw),p=incoming.profile,local=snapshot(storage,p),report=previewMerge(storage,incoming);const before=new Map();const journal={getItem:k=>storage.getItem(k),setItem(k,v){if(!before.has(k))before.set(k,storage.getItem(k));storage.setItem(k,v)}};
 try{
  for(const [k,s] of Object.entries(incoming.quests))if(local.quests[k]===undefined)writeProgress(journal,p,Number(k),s);
  const next=skills({...incoming.skills,...local.skills});if(Object.keys(next).length)journal.setItem(SKILLS+p,JSON.stringify(next));
  if(p.startsWith('journey:')&&incoming.abilities.length){const key=p.slice(8),entries=JSON.parse(storage.getItem(key)??'[]');journal.setItem(key,JSON.stringify([...new Set([...entries,...incoming.abilities])]))}
  setActiveProfile(journal,p);
 }catch(e){for(const [k,v] of [...before].reverse()){try{if(v===null)storage.removeItem(k);else storage.setItem(k,v)}catch{}}throw e}
 return report;
}

// Explicit cloud restore only: replace the selected profile's supported data.
// Keep unrelated legacy entries and other character records untouched.
export function replaceSnapshot(storage,raw){
 const incoming=validateSnapshot(raw),p=incoming.profile,local=snapshot(storage,p);
 const before=new Map(),write=(k,v)=>{if(!before.has(k))before.set(k,storage.getItem(k));storage.setItem(k,JSON.stringify(v))};
 const journal={getItem:k=>storage.getItem(k),setItem(k,v){if(!before.has(k))before.set(k,storage.getItem(k));storage.setItem(k,v)}};
 try{
  const quests={...incoming.quests};
  if(p.startsWith('journey:')){
   const key=p.slice(8),entries=JSON.parse(storage.getItem(key)??'[]');
   const kept=entries.filter(x=>!/^quest:[1-9]\d{0,8}$/.test(x)&&!abilityKey(x));
   for(const [id,status] of Object.entries(quests))if(status==='completed'){kept.push('quest:'+id);delete quests[id]}
   write(key,[...new Set([...kept,...incoming.abilities])]);
  }
  write('forever:quest-progress:v1:'+p,quests);
  write(SKILLS+p,incoming.skills);
  setActiveProfile(journal,p);
 }catch(e){for(const [k,v] of [...before].reverse()){try{if(v===null)storage.removeItem(k);else storage.setItem(k,v)}catch{}}throw e}
 return local;
}
