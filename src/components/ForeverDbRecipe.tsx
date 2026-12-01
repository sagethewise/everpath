import {useEffect,useState} from 'react';
import type {LiveRecipe} from '../data/recipes-imported';
import {liveRecipeData} from '../data/recipes-imported';

type Source={id?:number|null;type:string|null;name:string|null;zone:string|null;seenInForever:boolean;origin:string|null;priceCopper:number|null};
type Result={found:boolean;recipe:{name:string|null;spellId:number;skill:{orange:number|null;yellow:number|null;green:number|null;grey:number|null;orangeSource:string|null};newInForever:boolean;changedFromClassic:boolean;sources:Source[];scrolls?:{id:number;name:string}[];sourceCount:number;speculation:boolean;url:string|null}|null;build:string|null;checkedAt:string;attributionUrl:string};
const slugs:Record<string,string>={'First Aid':'first-aid','Blacksmithing':'blacksmithing','Leatherworking':'leatherworking','Enchanting':'enchanting','Engineering':'engineering','Herbalism':'herbalism','Skinning':'skinning','Alchemy':'alchemy','Tailoring':'tailoring','Mining':'mining','Cooking':'cooking','Fishing':'fishing'};
function professionSlug(id:number){const name=liveRecipeData.professions.find(p=>p.id===id)?.name||'';return slugs[name]||null;}
const coins=(c:number)=>`${Math.floor(c/10000)}g ${Math.floor((c%10000)/100)}s ${c%100}c`;
export function ForeverDbRecipe({recipe,open}:{recipe:LiveRecipe;open:boolean}){
 const [result,setResult]=useState<Result|null>(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);const slug=professionSlug(recipe.professionId);
 useEffect(()=>{if(!open||!slug)return;let cancelled=false;const controller=new AbortController();setBusy(true);setResult(null);setError('');
  fetch('/__everpath/foreverdb-recipe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug,spellId:recipe.id,name:recipe.name}),signal:controller.signal})
   .then(async r=>{const j=await r.json();if(!r.ok)throw Error(j.error||`HTTP ${r.status}`);return j as Result})
   .then(j=>{if(!cancelled)setResult(j)}).catch(e=>{if(!cancelled)setError(e instanceof Error?e.message:'Lookup unavailable')})
   .finally(()=>{if(!cancelled)setBusy(false)});return()=>{cancelled=true;controller.abort()};
 },[open,slug,recipe.id]);
 return <section className="ep-fdb-panel" aria-label="ForeverDB recipe acquisition">
  <div className="ep-fdb-panel__heading"><strong>How to learn · Recipe scroll sources</strong><a href="https://foreverdb.net" target="_blank" rel="noopener noreferrer">Data from ForeverDB.net ↗</a></div>
  {!slug?<p>Profession mapping unavailable; no unverified information shown.</p>:busy?<p>Checking ForeverDB recipe data…</p>:error?<p>ForeverDB unavailable: {error}. Blizzard recipe data remains available.</p>:!result?<p>Lookup not started.</p>:!result.found?<p>No matching ForeverDB spell ID found in the queried profession. No acquisition source is assumed.</p>:<>
   <p className="ep-fdb-panel__sub">Client build: {result.build||'Unspecified'} · {result.recipe?.newInForever?'New in Forever':result.recipe?.changedFromClassic?'Changed from Classic':'Recipe identified'}</p>
   {result.recipe?.speculation&&<p className="ep-fdb-panel__warning">ForeverDB marks this record as speculative. Verify in game.</p>}
   {result.recipe?.skill&&<div className="ep-fdb-panel__skills">{(['orange','yellow','green','grey'] as const).map(k=>result.recipe?.skill[k]!==null&&result.recipe?.skill[k]!==undefined?<span key={k} className={`ep-fdb-skill ep-fdb-skill--${k}`}>{k}: {result.recipe!.skill[k]}</span>:null)}</div>}
   {result.recipe?.skill.orangeSource==='classic'&&<p className="ep-fdb-panel__sub">Orange skill threshold is a Classic reference, not independently confirmed in Forever.</p>}
   {!!result.recipe?.scrolls?.length&&<div className="ep-fdb-scrolls"><strong>Recipe scroll items</strong>{result.recipe.scrolls.map(item=><a key={item.id} href={`https://foreverdb.net/item/${item.id}`} target="_blank" rel="noreferrer">{item.name} · #{item.id} ↗</a>)}</div>}
   {result.recipe?.sources.length?<ul className="ep-fdb-panel__sources">{result.recipe.sources.map((s,i)=><li key={i}><strong>{s.type||'Learning source'}{s.name?` · ${s.name}`:''}</strong>{s.zone?<span>{s.zone}</span>:null}{s.priceCopper!==null?<span>{coins(s.priceCopper)}</span>:null}{s.zone&&s.name&&/vendor|trainer|npc|quest/i.test(s.type||'')&&<a href={`#/atlas?mode=${/quest/i.test(s.type||'')?'quests':'npcs'}&zone=${encodeURIComponent(s.zone)}&q=${encodeURIComponent(s.name)}`}>View location in Atlas ↗</a>}<em>{s.seenInForever?'Observed in Forever':'Not confirmed in Forever'}</em></li>)}</ul>:<p>No trainer, vendor, quest or drop location was exposed in this response. A scroll source cannot be inferred from the crafted item.</p>}
   {result.recipe?.url&&<a href={result.recipe.url} target="_blank" rel="noopener noreferrer">View recipe on ForeverDB ↗</a>}
  </>}
  <small>ForeverDB combines client, Classic and in-game observations. Acquisition and availability may differ in your realm. ForeverDB is not affiliated with Blizzard.</small>
 </section>;
}
