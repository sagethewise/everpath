import {createRecipeAtlasService} from './recipe-atlas-service.mjs';
const professions=new Set(['alchemy','blacksmithing','cooking','enchanting','engineering','first-aid','fishing','herbalism','leatherworking','mining','skinning','tailoring','lockpicking']);
const text=(v)=>typeof v==='string'&&v.trim()?v.slice(0,180):null;
const integer=(v)=>Number.isSafeInteger(v)&&v>=0?v:null;
const list=v=>Array.isArray(v)?v:v&&typeof v==='object'?Object.values(v).flatMap(x=>Array.isArray(x)?x:[]):[];
const factionName=v=>typeof v==='string'?({alliance:'Alliance',horde:'Horde',both:'Both',neutral:'Neutral'})[v.toLowerCase()]??null:null;
const groupedSources=v=>Array.isArray(v)?v:v&&typeof v==='object'?Object.entries(v).flatMap(([key,rows])=>Array.isArray(rows)?rows.map(x=>x&&typeof x==='object'?{...x,faction:x.faction??factionName(key)}:x):[]):[];
const item=x=>{const id=integer(x?.itemId),name=text(x?.name);return id&&name?{id,name,count:integer(x.count)}:null};
export function sanitizeArchivedRecipe(raw){
 const r=raw.recipe,l=r.learnedFrom??{},s=l.sources??{},skills=r.skill??{};
 const entries=Array.isArray(s)?s.map(x=>[x.type??x.kind??'source',x]):[...groupedSources(s.trainers).map(x=>['trainer',x]),...groupedSources(s.vendors).map(x=>['vendor',x]),...groupedSources(s.quests).map(x=>['quest',x]),...groupedSources(s.drops).map(x=>['drop',x])];
 const unique=new Map();
 for(const [type,x] of entries){if(!x||typeof x!=='object')continue;const name=text(type==='quest'?(x.quest?.name??x.name??x.from):(x.name??x.from??x.npc?.name)),id=integer(type==='quest'?(x.questId??x.quest?.id??x.id):(x.npcId??x.id??x.npc?.id)),zone=text(x.zone?.name??x.zone??x.location?.zone?.name??x.location?.zone);if(!name&&!id)continue;
 const row={type:text(type),name,zone,id,seenInForever:x.seenInForever===true&&x.inferred!==true,origin:text(x.source),priceCopper:integer(x.price??x.priceCopper),faction:text(x.faction),costs:list(x.costs).filter(c=>text(c?.name)&&integer(c.amount)!==null).slice(0,10).map(c=>({name:text(c.name),amount:c.amount})),atlasTargets:[]};
 unique.set(JSON.stringify([row.type,row.id,row.name,row.zone,row.faction]),row);
 }
 const scrolls=new Map();for(const x of [...list(l.recipeItems),...list(r.recipeItems),s.recipeItem,...list(l.items)].filter(Boolean)){const id=integer(x.itemId??x.id),name=text(x.name);if(id&&name)scrolls.set(id,{id,name})}
 return {name:text(r.name),spellId:r.spellId,makes:item(r.makes),reagents:list(r.reagents).map(item).filter(Boolean).slice(0,40),skill:{orange:integer(skills.orange),yellow:integer(skills.yellow),green:integer(skills.green),grey:integer(skills.grey),orangeSource:text(skills.orangeSource)},newInForever:r.newInForever===true,changedFromClassic:r.changedFromClassic===true||Array.isArray(r.changedFromClassic)&&r.changedFromClassic.length>0,sources:[...unique.values()].sort((a,b)=>Number(b.seenInForever)-Number(a.seenInForever)).slice(0,80),scrolls:[...scrolls.values()],sourceCount:unique.size,speculation:r.speculation===true,url:typeof r.url==='string'&&r.url.startsWith('https://foreverdb.net/')?r.url:null,build:text(raw.build)};
}
export function createArchivedRecipeService({rpc,now=Date.now}){
 const resolve=createRecipeAtlasService({rpc});
 return async ({slug,spellId,name})=>{
 if(!professions.has(slug)||!Number.isSafeInteger(spellId)||spellId<1||spellId>100000000||typeof name!=='string'||!name.trim()||name.length>180)throw Error('Invalid recipe lookup');
 const raw=await rpc('everpath_read_recipe_record',{p_profession:slug,p_spell_id:spellId,p_name:name});
 const matched=raw?.source==='supabase-archive'&&raw.recipe?.spellId===spellId&&typeof raw.recipe.name==='string'&&raw.recipe.name.toLowerCase()===name.toLowerCase();
 const recipe=matched?sanitizeArchivedRecipe(raw):null;
 if(recipe){const sources=recipe.sources.flatMap((s,i)=>s.id&&s.name&&['trainer','vendor','drop','npc','quest'].includes(s.type)?[{kind:s.type,id:s.id,name:s.name,zone:s.type==='quest'?null:s.zone,i}]:[]);try{const result=await resolve({sources});for(const m of result.matches){const source=recipe.sources[sources[m.index].i];source.atlasTargets.push(m)}}catch{/* keep the original acquisition source; never guess a location */}}
 return {found:matched,recipe,build:matched?text(raw.build):null,checkedAt:new Date(now()).toISOString(),attributionUrl:'https://foreverdb.net',source:'supabase-archive'};
 };
}
