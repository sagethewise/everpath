import wings from '../src/data/instance-wings.json' with {type:'json'};
const id=v=>Number.isSafeInteger(v)&&v>0&&v<=999999999;
const key=v=>typeof v==='string'&&/^[1-9]\d{0,8}$/.test(v);
const text=v=>typeof v==='string'&&v.trim().length>0;
const bounded=(v,n)=>Array.isArray(v)&&v.length<=n;
export function parseLoot(r,itemId){
 if(r?.source!=='supabase-archive'||r.itemId!==itemId||!bounded(r.rows,100)||!Number.isSafeInteger(r.total)||r.total<r.rows.length||r.rows.some(x=>!key(x?.instance_id)||!text(x.instance_name)||!['dungeon','raid'].includes(x.kind)||!['boss','trash','notable'].includes(x.scope)||x.scope==='boss'&&!text(x.boss)||!['wing','parent-unassigned','instance'].includes(x.wing_status)|| (x.wing_status==='wing'?x.scope!=='boss'||!wings.some(w=>w.slug===x.wing_slug&&w.parentName===x.instance_name):x.wing_slug!==null)))throw Error('Invalid loot archive');
 return r;
}
const nullableText=v=>v===null||typeof v==='string';
function validSpellRefs(refs){
 return bounded(refs,10)&&refs.every(x=>id(x?.spellId)&&text(x.spellName)&&['matched','pending'].includes(x.spellStatus)&&nullableText(x.trigger)&&nullableText(x.triggerId)&&bounded(x.classes,20)&&x.classes.every(text)&&bounded(x.recipes,20)&&x.recipes.every(y=>x.spellStatus==='matched'&&x.triggerId==='6'&&text(y?.profession)&&text(y.name)));
}
export function parseQuestLinks(r,questId){
 if(r?.source!=='supabase-archive'||r.questId!==questId||typeof r.exists!=='boolean'||!bounded(r.rewards,100)||!bounded(r.instances,100)||!Number.isSafeInteger(r.rewardCount)||r.rewardCount<r.rewards.length||!r.exists&&(r.rewards.length||r.instances.length)||r.rewards.some(x=>!key(x?.id)||!text(x.name)||x.spellRefs!==undefined&&!validSpellRefs(x.spellRefs))||r.instances.some(x=>typeof x?.slug!=='string'||!/^[a-z0-9-]{1,80}$/.test(x.slug)||!text(x.evidence)))throw Error('Invalid quest links archive');
 return r;
}
export function createRelationshipService({rpc}){
 return {loot:async idValue=>{if(!id(idValue)||idValue>100000000)throw Error('Invalid item ID');return parseLoot(await rpc('everpath_item_instance_loot',{p_id:idValue}),idValue)},quest:async idValue=>{if(!id(idValue))throw Error('Invalid quest ID');return parseQuestLinks(await rpc('everpath_quest_item_links',{p_id:idValue}),idValue)}};
}
