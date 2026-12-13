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
 return {id:id(v.id??v.npcId),type:text(v.type,30),name:name(v),zone,mapId:id(l.uiMapId??l.mapId),coordinates:zone&&!instance?coordinates(l.coordinates??l):null,instance,source:source(v.source??l.source),seenInForever:typeof v.seenInForever==='boolean'?v.seenInForever:null};
}
export function contacts(v){return (Array.isArray(v)?v:v?[v]:[]).flatMap(s=>[s,...list(s?.others)]).slice(0,30).map(contact).filter(Boolean);}
export function chain(v){
 const links=value=>list(value).slice(0,60).filter(v=>v&&typeof v==='object').map(v=>({id:id(v.questId??v.id),name:name(v),relation:text(v.relation,80),source:source(v.source)})).filter(v=>v.id&&v.name);
 return {previous:links(v?.previous),next:links(v?.next),questLine:v?.questLine?{name:name(v.questLine),part:num(v.questLine.part),of:num(v.questLine.of)}:null};
}
export function normalizeQuest(raw,expectedId){
 const d=raw?.data??raw;if(!d||!name(d)||id(d.id)!==expectedId)throw Error('Quest identity mismatch');
 return {id:d.id,name:name(d),notImplemented:d.notImplemented===true,requiredFactions:list(d.requiredFactions).slice(0,20).map(f=>({id:id(f.id),name:name(f),standing:typeof f.standing==='number'?num(f.standing):text(f.standing),source:source(f.source)})).filter(f=>f.name),zone:zoneName(d.zone),level:num(d.level),requiredLevel:num(d.requiredLevel),side:questSide(d.side),source:source(d.source),knownInForever:typeof d.knownInForever==='boolean'?d.knownInForever:null,starts:contacts(d.starts),ends:contacts(d.ends),objectives:list(d.objectives).slice(0,30).map(o=>({name:text(o?.description??o?.text??o?.name,300),count:num(o?.count??o?.quantity),countSource:text(o?.countSource),countClassic:num(o?.countClassic)})).filter(o=>o.name),description:text(d.objectiveText??d.objective??d.description,500),rewards:items([...(Array.isArray(d.rewards)?d.rewards:list(d.rewards?.items)),...list(d.rewards?.choiceItems)]),rewardChoices:items(d.rewards?.choiceItems),reputationRewards:list(d.rewards?.reputation??d.reputationRewards).slice(0,30).map(f=>({id:id(f.factionId??f.id),name:name(f.faction??f),amount:num(f.amount??f.value??f.reputation),source:source(f.source)})),sources:list(d.sources).slice(0,30).map(s=>({key:text(s.key),label:text(s.label),licence:text(s.licence),url:text(s.url,500)})),xp:num(d.rewards?.xp??d.xp??d.experience),money:num(d.rewards?.money??d.money),shareable:typeof d.shareable==='boolean'?d.shareable:null,chain:chain(d.chain),sourceUrl:`https://foreverdb.net/quest/${d.id}`};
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
