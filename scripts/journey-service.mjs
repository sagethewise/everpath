export const journeySlugs={class:['druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior'],profession:['alchemy','blacksmithing','cooking','enchanting','engineering','first-aid','fishing','herbalism','leatherworking','mining','skinning','tailoring','lockpicking']};
const id=v=>Number.isSafeInteger(v)&&v>0&&v<=999999999;
const text=v=>typeof v==='string'&&v.trim().length>0;
const num=v=>v===null||Number.isSafeInteger(v)&&v>=0&&v<=9999;
const nullableText=v=>v===null||typeof v==='string';
export function validJourney(kind,slug){return Object.hasOwn(journeySlugs,kind)&&journeySlugs[kind].includes(slug)}
export function parseJourney(r,kind,slug){
 if(!validJourney(kind,slug)||r?.source!=='supabase-archive'||r.kind!==kind||r.slug!==slug||r.valid!==true||!Array.isArray(r.rows)||r.rows.length>250||!Number.isSafeInteger(r.total)||r.total<r.rows.length||r.rows.length!==Math.min(r.total,250))throw Error('Invalid journey archive');
 const ids=new Set();
 for(const x of r.rows){
  if(!id(x?.id)||ids.has(x.id)||!text(x.name)||!['indexed','detailed'].includes(x.status)||!num(x.requiredLevel)||!nullableText(x.faction)||!nullableText(x.zone)||!num(x.candidateSkill)||!Array.isArray(x.candidateVersions)||x.candidateVersions.length>5||x.candidateVersions.some(v=>v!=='1.1.15')||!Array.isArray(x.curatedSources)||x.curatedSources.length>20||x.curatedSources.some(v=>!text(v))||!Array.isArray(x.recipes)||x.recipes.length>30||(!x.candidateVersions.length&&!x.curatedSources.length&&!x.recipes.length)||x.candidateSkill!==null&&(!x.candidateVersions.length||kind!=='profession')||kind==='class'&&x.recipes.length||kind==='profession'&&x.curatedSources.length)throw Error('Invalid journey quest');
  ids.add(x.id);
  for(const y of x.recipes){if(!id(y?.spellId)||!text(y.name)||!num(y.learnAtSkill)||!nullableText(y.skillSource)||y.inForeverClient!==null&&typeof y.inForeverClient!=='boolean')throw Error('Invalid journey recipe')}
 }
 return r;
}
export function createJourneyService({rpc}){return async ({kind,slug}={})=>{if(!validJourney(kind,slug))throw Error('Invalid journey query');return parseJourney(await rpc('everpath_journey_quests',{p_kind:kind,p_slug:slug}),kind,slug)}}
