/** Preserve provider evidence per loot line. Never infer class eligibility, chance or verification. */
const text=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
const id=v=>Number.isSafeInteger(v)&&v>0?v:null;
const list=v=>Array.isArray(v)?v:[];
const icon=v=>typeof v==='string'&&/^[a-z0-9_]{1,120}$/i.test(v)?'https://render.worldofwarcraft.com/us/icons/56/'+v.toLowerCase()+'.jpg':typeof v==='string'&&/^https:\/\/(?:[a-z0-9-]+\.)*(?:foreverdb\.net|worldofwarcraft\.com|wowhead\.com|zamimg\.com)\//i.test(v)?v.slice(0,500):'';
const name=v=>text(typeof v==='string'?v:v?.name);
const provenance=v=>list(v).slice(0,20).map(s=>({label:text(s?.label??s?.key),licence:text(s?.licence),url:typeof s?.url==='string'&&/^https:\/\//i.test(s.url)?s.url.slice(0,500):''})).filter(s=>s.label||s.licence);
export function normalizeDungeonItem(v){
 if(!v||typeof v!=='object')return null;
 const itemId=id(v.itemId??v.item?.itemId??v.item?.id??v.id),itemName=name(v.name??v.item);
 if(!itemId)return null;
 const meta=v.item&&typeof v.item==='object'?{...v.item,...v}:v;
 const classes=Array.isArray(meta.classes)?meta.classes.map(name).filter(Boolean):null;
 const source=text(v.source)||text(v.source?.label??v.source?.name);
 const observed=v.seenInForever===true||/^seen in (wow )?forever(?:\b|$)/i.test(source);
 const rawChance=number(v.dropChance?.percent??v.dropChance?.chance??v.dropChance??v.chance);const chance=rawChance!==null&&rawChance<=100?rawChance:null;
 return {itemId,name:itemName||'Item #'+itemId,icon:icon(meta.icon),quality:typeof meta.quality==='number'?number(meta.quality):name(meta.quality),slot:name(meta.slot??meta.inventoryType),itemLevel:number(meta.itemLevel),requiredLevel:number(meta.requiredLevel),classes,source,observed,seen:number(v.timesSeen??v.seen??v.count),chance,kills:number(v.kills??v.killCount??v.dropChance?.kills),sources:provenance(v.sources)};
}
const items=v=>list(v).map(normalizeDungeonItem).filter(Boolean);
const abilityRows=b=>list(b?.abilities??b?.spells??b?.mechanics??b?.creature?.abilities).slice(0,60).flatMap(a=>{
 const ability=name(a?.name??a?.spell??a),spellId=id(a?.spellId??a?.spell?.id??a?.id);if(!ability&&!spellId)return [];
 return [{id:spellId,name:ability||'Spell #'+spellId,description:text(a?.description??a?.spell?.description??a?.text,1200),source:text(a?.source??a?.source?.label??a?.source?.name),interruptible:typeof a?.interruptible==='boolean'?a.interruptible:null,dispellable:typeof a?.dispellable==='boolean'?a.dispellable:null}];
});
export function normalizeFullLoot(raw){
 const d=raw?.data??raw??{};
 const bosses=list(d.bosses).map(b=>({id:id(b?.id??b?.creatureId??b?.creature?.id),encounterId:id(b?.encounterId),name:name(b?.name??b?.creature??b),abilities:abilityRows(b),source:text(b?.source??b?.source?.label),loot:items(b?.loot??b?.items),lootProvided:Array.isArray(b?.loot??b?.items)})).filter(b=>b.name);
 const trash=list(d.trashLoot).flatMap(row=>{
  if(Array.isArray(row?.loot??row?.items))return items(row.loot??row.items).map(item=>({...item,creature:name(row.creature??row.name)}));
  const item=normalizeDungeonItem(row);return item?[{...item,creature:name(row.creature??row.creatureName??row.mobName)}]:[];
 });
 const notable=items(d.notableLoot??d.loot);const quests=list(d.quests??d.dungeonQuests).flatMap(q=>{const questId=id(q?.questId??q?.id),questName=name(q);return questId&&questName?[{id:questId,name:questName,level:number(q.level),side:text(q.side??q.faction),source:text(q.source??q.source?.label),knownInForever:q.knownInForever===true}]:[]});
 return {bosses,trash,notable,quests,questsProvided:Array.isArray(d.quests??d.dungeonQuests),trashProvided:Array.isArray(d.trashLoot),bossesProvided:Array.isArray(d.bosses),build:text(raw?.meta?.build),sources:provenance(d.sources)};
}
