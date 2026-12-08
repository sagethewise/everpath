/** Whitelisted, bounded public fields. No raw upstream JSON is sent to the browser. */
export const text=(v,n=180)=>typeof v==='string'?v.trim().slice(0,n):'';
export const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
export const id=v=>Number.isSafeInteger(v)&&v>0?v:null;
export const list=v=>Array.isArray(v)?v:[];
export const norm=v=>text(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export const name=v=>text(typeof v==='string'?v:v?.name??v?.n??v?.item?.name??v?.npc?.name);
export const zoneName=v=>text(typeof v==='string'?v:v?.name??v?.n??v?.zoneName);
export const questSide=v=>({a:'Alliance',alliance:'Alliance',h:'Horde',horde:'Horde'}[text(v,30).toLowerCase()]??text(v,30));
export const source=v=>text(typeof v==='string'?v:v?.name??v?.type)||'ForeverDB.net';
export const coordinates=v=>num(v?.x)!==null&&num(v?.y)!==null&&v.x<=100&&v.y<=100?{x:v.x,y:v.y}:null;
export const range=v=>{const min=num(Array.isArray(v)?v[0]:v?.min??v?.from),max=num(Array.isArray(v)?v[1]:v?.max??v?.to);return min!==null||max!==null?{min,max}:null};
export function items(value){return list(value).slice(0,150).filter(v=>v!=null).map(v=>({id:id(v?.itemId??v?.item?.id??v?.id),name:name(v),quantity:num(v?.quantity??v?.count??v?.amount),source:source(v?.source)})).filter(v=>v.name||v.id);}
export function costs(value){
 const rows=Array.isArray(value)?value:value&&typeof value==='object'?[value]:[];
 return rows.slice(0,15).filter(v=>v&&typeof v==='object').map(v=>({name:text(v.currency?.name??v.item?.name??v.name??v.currencyName??(typeof v.currency==='string'?v.currency:'')),amount:num(v.amount??v.quantity??v.count??v.cost),itemId:id(v.itemId??v.item?.id),currencyId:id(v.currencyId??v.currency?.id)})).filter(v=>v.amount!==null&&(v.name||v.itemId||v.currencyId));
}
export function contact(v){
 if(!v||typeof v!=='object')return null;
 const l=v.location??v.position??v,zone=zoneName(l.zone??v.zone),instance=name(v.instance??l.instance);
 // An instance-local position is never interpreted on a world-zone image.
 return {id:id(v.id??v.npcId),type:text(v.type,30),name:name(v),zone,mapId:id(l.uiMapId??l.mapId),coordinates:zone&&!instance?coordinates(l):null,instance,source:source(v.source??l.source),seenInForever:typeof v.seenInForever==='boolean'?v.seenInForever:null};
}
export function contacts(v){return (Array.isArray(v)?v:v?[v]:[]).flatMap(s=>[s,...list(s?.others)]).slice(0,30).map(contact).filter(Boolean);}
export function chain(v){
 const links=value=>list(value).slice(0,60).filter(v=>v&&typeof v==='object').map(v=>({id:id(v.questId),name:name(v),relation:text(v.relation,80),source:source(v.source)})).filter(v=>v.id&&v.name);
 return {previous:links(v?.previous),next:links(v?.next),questLine:v?.questLine?{name:name(v.questLine),part:num(v.questLine.part),of:num(v.questLine.of)}:null};
}
/** Optional detail fields: do not infer rewards from absent or unrecognized upstream fields. */
export function normalizeQuestRewards(d){
 const r=d?.rewards&&typeof d.rewards==='object'&&!Array.isArray(d.rewards)?d.rewards:{};
 const xp=num(r.experience??r.xp??d.experienceReward??d.rewardXP),money=num(r.moneyCopper??d.rewardMoneyCopper);
 const guaranteed=items(r.guaranteed??r.items??d.rewardItems),choices=items(r.choices??r.choiceItems??d.rewardChoiceItems);
 const reputation=list(r.reputation??d.reputationRewards).slice(0,30).map(v=>({name:name(v?.faction??v?.factionName??v),amount:typeof v?.amount==='number'&&Number.isFinite(v.amount)?v.amount:null,source:source(v?.source??r.source??d.source)})).filter(v=>v.name&&v.amount!==null);
 if(!guaranteed.length&&!choices.length&&xp===null&&money===null&&!reputation.length)return null;
 return {guaranteed,choices,experience:xp,moneyCopper:money,reputation,source:source(r.source??d.source)};
}
export function normalizeQuest(raw,expectedId){
 const d=raw?.data??raw;if(!d||!name(d)||id(d.id)!==expectedId)throw Error('Quest identity mismatch');
 return {id:d.id,name:name(d),completionGuide:text(d.objectiveText??d.objectivesText??d.completionGuide,1800),guideSource:source(d.source),objectives:list(d.objectives).filter(o=>o&&typeof o==='object').slice(0,80).map(o=>({id:id(o.id),type:text(o.type,40),targetId:id(o.targetId??o.objectId),required:num(o.required??o.amount??o.count),text:text(o.text??o.description,500)})).filter(o=>o.text||o.type||o.targetId),rewards:normalizeQuestRewards(d),zone:zoneName(d.zone),level:num(d.level),requiredLevel:num(d.requiredLevel),side:questSide(d.side),source:source(d.source),knownInForever:typeof d.knownInForever==='boolean'?d.knownInForever:null,starts:contacts(d.starts),ends:contacts(d.ends),chain:chain(d.chain),sourceUrl:`https://foreverdb.net/quest/${d.id}`};
}
export function vendorItem(v){
 if(!v||typeof v!=='object')return null;const itemName=name(v),itemId=id(v.itemId??v.item?.id);
 return itemName||itemId?{id:itemId,name:itemName||`Item #${itemId}`,priceCopper:Number.isSafeInteger(v.price)&&v.price>=0?v.price:null,unitPriceCopper:num(v.pricePerItem),stack:id(v.stack),limited:typeof v.limited==='boolean'?v.limited:null,stock:num(v.limitedStockCount),costs:costs(v.costs),seenInForever:typeof v.seenInForever==='boolean'?v.seenInForever:null,source:source(v.source??(v.classicData?'Classic reference':null))}:null;
}
export function rank(v){return {name:name(v),minSkill:num(v?.minSkill??v?.requiredSkill??v?.skillRequired??v?.requiresSkill),skillCap:num(v?.skillCap??v?.maxSkill??v?.cap),requiredLevel:num(v?.requiredLevel),costCopper:num(v?.trainerCost??v?.cost)};}
export function recipeForTrainer(r,trainerId,zone){
 if(!r||!id(r.spellId)||!name(r))return null;
 const matching=list(r.learnedFrom?.sources).filter(s=>{
  const npc=s?.trainer??s?.npc??s;const type=text(s?.type??s?.method??s?.kind).toLowerCase(),place=zoneName(s?.zone??s?.location?.zone??npc?.zone??npc?.location?.zone);
  return /trainer|training/.test(type)&&id(npc?.id??s?.npcId)===trainerId&&(!place||norm(place)===norm(zone));
 });
 if(!matching.length)return null;
 return {id:r.spellId,name:name(r),skill:num(r.skill?.orange),costCopper:num(matching[0].trainerCost??matching[0].price??matching[0].cost),source:source(matching[0].source),seenInForever:matching.some(s=>s.seenInForever===true)};
}
export function normalizeLoot(d){return items(d?.notableLoot??d?.loot??d?.items);}
