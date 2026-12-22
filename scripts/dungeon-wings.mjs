/** Display identities, not invented provider instance IDs. Reviewed Dungeon Diaries wing definitions. */
import definitions from '../src/data/instance-wings.json' with {type:'json'};
const normalize=v=>String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');
export const wingDefinition=slug=>definitions.find(w=>w.slug===slug)??null;
export function projectWingCatalogue(rows){
 const names=new Set(rows.map(r=>normalize(r.name)));
 return rows.flatMap(row=>{
  const direct=definitions.find(w=>normalize(w.name)===normalize(row.name));
  if(direct)return [{...row,wingSlug:direct.slug,parentSlug:direct.parentSlug,parentName:direct.parentName,wingScope:row.id!=null?'provider':'reference'}];
  const wings=definitions.filter(w=>normalize(w.parentName)===normalize(row.name));
  if(!wings.length||row.kind!=='dungeon')return [row];
  return wings.filter(w=>!names.has(normalize(w.name))).map(w=>({...row,name:w.name,wingSlug:w.slug,parentSlug:w.parentSlug,parentName:w.parentName,wingScope:row.id!=null?'parent':'reference',minLevel:w.min,maxLevel:w.max,levelSource:w.levelSource,levelScope:w.levelScope,capacity:w.group,zone:row.zone||w.zone,coordinates:null,bosses:[]}));
 }).sort((a,b)=>(a.minLevel??999)-(b.minLevel??999)||a.name.localeCompare(b.name));
}
export function scopeWingGuide(result,definition){
 if(!definition)return result;
 const guides=(result?.guides??[]).filter(g=>g.slug===definition.guideSlug).map(g=>{
  const p=g.payload??{},bosses=(Array.isArray(p.bosses)?p.bosses:[]).filter(b=>!definition.wing||b.wing===definition.wing||b.wing==='Shared');
  // Quest links require independent exact wing evidence; parent prose/prep is not inherited.
  return {...g,payload:{bosses,sources:Array.isArray(p.sources)?p.sources:[],classic:p.classic===true,quests:[],prep:[],note:null,notice:null}};
 });
 return {...result,guides,status:guides.length?'published':result?.status==='unavailable'?'unavailable':'not-found'};
}
export function scopeWingJournal(journal,guide){
 const names=new Set((guide?.guides??[]).flatMap(g=>(g.payload?.bosses??[]).map(b=>String(b.name??'').trim().toLowerCase())).filter(Boolean));
 return {...journal,bosses:journal.bosses.filter(b=>names.has(b.name.trim().toLowerCase())),trash:[],notable:[],quests:[],trashProvided:false,questsProvided:false,bossesProvided:journal.bossesProvided&&names.size>0};
}
