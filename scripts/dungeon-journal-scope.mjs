import {projectWingCatalogue} from './dungeon-wings.mjs';
/** Dungeon Diaries is the publication allowlist. Provider status "classic" is not itself exclusion. */
const norm=s=>String(s??'').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^the/,'');
export function instanceKey(name){const n=norm(name);return ({onyxia:'onyxiaslair',stockade:'stormwindstockade',stormwindstockades:'stormwindstockade',templeofatalhakkar:'sunkentemple'})[n]??n}
const sort=(a,b)=>(a.minLevel??999)-(b.minLevel??999)||a.name.localeCompare(b.name);
export function scopeForeverJournal(live,refs){
 const canonical=refs.some(r=>r.slug)?refs:projectWingCatalogue(refs);
 let referenceCount=0;
 const instances=canonical.map(ref=>{
  const same=live.find(r=>instanceKey(r.name)===instanceKey(ref.name)&&r.providerStatus!=='other');
  const parent=ref.parentName&&live.find(r=>instanceKey(r.name)===instanceKey(ref.parentName)&&r.providerStatus!=='other');
  const row=same??parent;
  if(!row){referenceCount++;return ref}
  const entrances=(ref.entrances??[]).length?ref.entrances:(row.entrances??[]).map(e=>({...e,scope:parent&&!same?'shared-approach':e.scope??'entrance'}));
  return {...row,...ref,id:row.id??ref.id,providerStatus:row.providerStatus??ref.providerStatus,entrances,zone:ref.zone||row.zone,coordinates:parent&&!same?null:ref.coordinates??row.coordinates,wingScope:ref.wingSlug?(same?'provider':'parent'):ref.wingScope,bosses:ref.wingSlug&&!same?[]:row.bosses??ref.bosses};
 });
 return {instances:instances.sort(sort),referenceCount};
}
const valid=e=>typeof e.zone==='string'&&e.zone.trim()&&Number.isFinite(e.x)&&Number.isFinite(e.y)&&e.x>=0&&e.x<=100&&e.y>=0&&e.y<=100&&!(e.x===0&&e.y===0);
/** One map row per actual approach and region; wing identities remain distinct in Journal. */
export function instanceAtlasEntrances(rows){
 const result=new Map();
 for(const row of rows){
  for(const e of row.entrances??[]){
   if(!valid(e))continue;
   const shared=e.scope==='shared-approach'&&row.parentSlug;
   const slug=shared?row.parentSlug:row.slug??instanceKey(row.name);
   const key=slug+':'+norm(e.zone)+':'+e.x+':'+e.y;
   if(result.has(key))continue;
   result.set(key,{...row,slug,name:shared?row.parentName:row.name,zone:e.zone,coordinates:{x:e.x,y:e.y},entranceScope:e.scope??'entrance',entranceKey:key,wingSlug:shared?undefined:row.wingSlug});
  }
 }
 return [...result.values()].sort(sort);
}
