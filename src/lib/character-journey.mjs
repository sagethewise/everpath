import {validProfile,activeProfile,suggestProgress} from './quest-progress.mjs';
const PREFIX='forever:journey-plan:v1:';
export const CLASSES=['druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior'];
export const PROFESSIONS={alchemy:171,blacksmithing:164,cooking:185,enchanting:333,engineering:202,'first-aid':129,fishing:356,herbalism:182,leatherworking:165,mining:186,skinning:393,tailoring:197,lockpicking:null};
const FACTIONS=['alliance','horde'];
const isId=n=>Number.isSafeInteger(n)&&n>0&&n<=999999999;
const number=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const nullableLevel=n=>number(n,100)&&n>0?n:null;
const named=s=>typeof s==='string'&&s.trim().length>0&&s.length<=240;
const norm=s=>typeof s==='string'?s.trim().toLowerCase():'';
const slug=s=>norm(s).replace(/\s+/g,'-');
function identity(p){if(!validProfile(p))throw Error('Invalid profile');if(!p.startsWith('journey:'))return {classSlug:'',faction:''};const [c,f]=JSON.parse(p.slice('journey:everpath:journey:v1:'.length));return {classSlug:CLASSES.includes(slug(c))?slug(c):'',faction:FACTIONS.includes(norm(f))?norm(f):''}}
export function taskKey(task){return task.kind+':'+(task.kind==='recipe'?task.profession+':':'')+task.id}
function validTask(t){if(!t||!['quest','spell','recipe'].includes(t.kind)||!isId(t.id)||!named(t.name)||typeof t.reviewed!=='boolean'||t.kind==='recipe'&&!Object.hasOwn(PROFESSIONS,t.profession))throw Error('Invalid task');return {kind:t.kind,id:t.id,name:t.name,reviewed:t.reviewed,...(t.kind==='recipe'?{profession:t.profession}:{})}}
export function validatePlan(profile,v){const pinned=identity(profile);if(!v||v.version!==1||v.level!==null&&nullableLevel(v.level)===null||!['',...CLASSES].includes(v.classSlug)||!['',...FACTIONS].includes(v.faction)||v.profession!==''&&!Object.hasOwn(PROFESSIONS,v.profession)||!Array.isArray(v.tasks)||v.tasks.length>100)throw Error('Invalid journey plan');const tasks=v.tasks.map(validTask);if(new Set(tasks.map(taskKey)).size!==tasks.length)throw Error('Duplicate task');return {version:1,level:v.level,classSlug:pinned.classSlug||v.classSlug,faction:pinned.faction||v.faction,profession:v.profession,tasks}}
export function readPlan(storage,p){const raw=storage.getItem(PREFIX+p),id=identity(p);return validatePlan(p,raw===null?{version:1,level:null,...id,profession:'',tasks:[]}:JSON.parse(raw))}
export function writePlan(storage,p,plan){if(activeProfile(storage)!==p)throw Error('Profile changed');const v=validatePlan(p,plan);storage.setItem(PREFIX+p,JSON.stringify(v));return v}
export function pinnedIdentity(p){return identity(p)}
export function addTask(plan,task){const t=validTask({...task,reviewed:false});return plan.tasks.some(v=>taskKey(v)===taskKey(t))?plan:{...plan,tasks:[...plan.tasks,t]}}
export function questLeads(rows,plan,progress,kind,skill){
 if(!Array.isArray(rows))throw Error('Invalid quest rows');
 return rows.filter(q=>isId(q?.id)&&named(q.name)&&['detailed','indexed'].includes(q.status)&&progress[q.id]!=='completed').flatMap(q=>{
 const side=norm(q.faction),required=nullableLevel(q.requiredLevel);
 if(plan.faction&&FACTIONS.includes(side)&&side!==plan.faction)return [];
 const candidateSkill=number(q.candidateSkill,9999)?q.candidateSkill:null;
 const above=plan.level!==null&&required!==null&&required>plan.level||kind==='profession'&&number(skill,9999)&&candidateSkill!==null&&candidateSkill>skill;
 const state=progress[q.id]==='active'?'active':above?'future':q.status!=='detailed'||kind==='profession'&&(!number(skill,9999)||candidateSkill===null)||required===null||plan.level===null||!plan.faction||!['alliance','horde','both','neutral','both factions'].includes(side)?'review':'threshold';
 return [{id:q.id,name:q.name,level:required,zone:typeof q.zone==='string'?q.zone:null,state,kind,skill:number(q.candidateSkill,9999)?q.candidateSkill:null}];
 }).sort((a,b)=>order(a.state)-order(b.state)||(a.level??999)-(b.level??999)||a.id-b.id)
}
function order(s){return ({active:0,threshold:1,lead:1,future:2,review:3,blocked:4})[s]??9}
export function graphLeads(graph,plan,progress){
 if(!graph?.exists)return [];
 const nodes=new Map(graph.nodes.map(n=>[n.id,n]));
 return suggestProgress(graph,progress,{level:plan.level??undefined,faction:plan.faction}).flatMap(r=>{
 const n=nodes.get(r.id);if(!n||!isId(n.id)||!named(n.name)||r.id===graph.rootId||['reference','completed'].includes(r.state))return [];
 const cls=Array.isArray(n.classes)?n.classes.map(slug):null,side=norm(n.side);
 if(plan.classSlug&&cls?.length&&cls.every(c=>CLASSES.includes(c))&&!cls.includes(plan.classSlug))return [];
 if(plan.faction&&FACTIONS.includes(side)&&side!==plan.faction)return [];
 const completeContext=plan.level!==null&&nullableLevel(n.requiredLevel)!==null&&!!plan.faction&&['alliance','horde','both','neutral','both factions'].includes(side)&&cls!==null&&(!cls.length||!!plan.classSlug&&cls.includes(plan.classSlug));
 const state=r.state==='lead'&&!completeContext?'review':r.state;
 return [{id:n.id,name:n.name,level:nullableLevel(n.requiredLevel),state,kind:'chain',zone:null,skill:null}];
 }).sort((a,b)=>order(a.state)-order(b.state)||a.id-b.id)
}
export function spellLeads(rows,plan){
 return rows.flatMap(r=>{
 const id=r.id??r.spell_id,name=r.name,status=r.status??r.detail_status,relations=r.relationKinds??r.relation_kinds,level=nullableLevel(r.classRequiredLevel??r.class_required_level),detailLevel=nullableLevel(r.requiredLevel??r.spell_required_level);
 if(!isId(id)||!named(name)||!Array.isArray(relations)||!relations.includes('ability'))return [];
 // Talent/ability overlap or conflicting thresholds are never presented as eligible.
 const exact=status==='matched'&&relations.every(k=>k==='ability')&&level!==null&&(detailLevel===null||detailLevel===level);
 return [{id,name,level,rank:typeof r.rank==='string'?r.rank:null,state:exact&&plan.level!==null?(level>plan.level?'future':'threshold'):'review'}];
 }).sort((a,b)=>order(a.state)-order(b.state)||(a.state==='threshold'?(b.level??0)-(a.level??0):(a.level??999)-(b.level??999))||a.id-b.id)
}
export function recipeLeads(rows,profession,skill){
 if(!Object.hasOwn(PROFESSIONS,profession))return [];
 return rows.flatMap(r=>{
 const id=r.recipe_id??r.id,name=r.recipe_name??r.name,owner=r.professionSlug??r.profession,required=r.learn_at_skill??r.skill,source=r.skill_source??r.skillSource,status=r.spell_detail_status??r.spellStatus;
 if(!isId(id)||!named(name)||owner!==profession||r.identity_status==='owner_conflict')return [];
 const known=number(required,9999)&&typeof source==='string'&&source.trim()&&norm(source)!=='unknown'&&status==='matched';
 return [{id,name,skill:number(required,9999)?required:null,source:typeof source==='string'?source:null,state:known&&number(skill,9999)?(required>skill?'future':'threshold'):'review'}];
 }).sort((a,b)=>order(a.state)-order(b.state)||(a.state==='threshold'?(b.skill??0)-(a.skill??0):(a.skill??99999)-(b.skill??99999))||a.id-b.id)
}
