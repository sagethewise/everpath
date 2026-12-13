/** Preserve provider evidence per loot line. Never infer class eligibility, chance or verification. */
const text=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
const id=v=>Number.isSafeInteger(v)&&v>0?v:null;
const list=v=>Array.isArray(v)?v:[];
const name=v=>text(typeof v==='string'?v:v?.name);
const provenance=v=>list(v).slice(0,20).map(s=>({label:text(s?.label??s?.key),licence:text(s?.licence),url:typeof s?.url==='string'&&/^https:\/\//i.test(s.url)?s.url.slice(0,500):''})).filter(s=>s.label||s.licence);
export function normalizeDungeonItem(v){
 if(!v||typeof v!=='object')return null;
 const itemId=id(v.itemId??v.item?.id??v.id),itemName=name(v.name??v.item);
 if(!itemId||!itemName)return null;
 const classes=Array.isArray(v.classes)?v.classes.map(name).filter(Boolean):null;
 const source=text(v.source)||text(v.source?.label??v.source?.name);
 const observed=v.seenInForever===true||/^seen in (wow )?forever$/i.test(source);
 const chance=number(v.dropChance??v.chance);
 return {itemId,name:itemName,quality:typeof v.quality==='number'?number(v.quality):text(v.quality),slot:text(v.slot??v.inventoryType),itemLevel:number(v.itemLevel),requiredLevel:number(v.requiredLevel),classes,source,observed,seen:number(v.timesSeen??v.seen??v.count),chance,kills:number(v.kills??v.killCount),sources:provenance(v.sources)};
}
const items=v=>list(v).map(normalizeDungeonItem).filter(Boolean);
export function normalizeFullLoot(raw){
 const d=raw?.data??raw??{};
 const bosses=list(d.bosses).map(b=>({id:id(b?.id??b?.creatureId),name:name(b),loot:items(b?.loot),lootProvided:Array.isArray(b?.loot)})).filter(b=>b.name);
 const trash=list(d.trashLoot).flatMap(row=>{
  if(Array.isArray(row?.loot))return items(row.loot).map(item=>({...item,creature:name(row.creature??row.name)}));
  const item=normalizeDungeonItem(row);return item?[{...item,creature:name(row.creature??row.creatureName??row.mobName)}]:[];
 });
 return {bosses,trash,trashProvided:Array.isArray(d.trashLoot),bossesProvided:Array.isArray(d.bosses),build:text(raw?.meta?.build),sources:provenance(d.sources)};
}
