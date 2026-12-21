import {localAtlasZones} from '../data/atlas';
import {recipeAtlasHref} from '../lib/recipe-atlas-links.mjs';
import {matchRecipeQuests,type RecipeQuestRow} from '../lib/recipe-quest-references.mjs';
import {useProfessionQuestArchive} from '../lib/use-profession-quest-archive';
import {useTranslation} from '../lib/language';
import {useEffect,useState} from 'react';
import {ChevronRight,MapPin} from 'lucide-react';
import type {LiveRecipe} from '../data/recipes-imported';
import {liveRecipeData} from '../data/recipes-imported';
import acquisition from '../data/recipe-acquisition.json';

type AtlasTarget={kind:string;id:number;name:string;zone:string;evidence:string;observed:boolean};
type Source={atlasTargets?:AtlasTarget[];faction?:string|null;costs?:{name:string;amount:number}[];id?:number|null;type:string|null;name:string|null;zone:string|null;seenInForever:boolean;origin:string|null;priceCopper:number|null};
type ArchiveItem={id:number;name:string;count:number|null};
type Result={found:boolean;recipe:{name:string|null;spellId:number;makes?:ArchiveItem|null;reagents?:ArchiveItem[];skill:{orange:number|null;yellow:number|null;green:number|null;grey:number|null;orangeSource:string|null};newInForever:boolean;changedFromClassic:boolean;sources:Source[];scrolls?:{id:number;name:string}[];sourceCount:number;speculation:boolean;url:string|null}|null;build:string|null;checkedAt:string;attributionUrl:string};
const supported=new Set(['alchemy','blacksmithing','cooking','enchanting','engineering','first-aid','fishing','herbalism','leatherworking','mining','skinning','tailoring','lockpicking']);
function professionSlug(id:number){const slug=liveRecipeData.professions.find(p=>p.id===id)?.name.toLowerCase().replace(/ /g,'-');return slug&&supported.has(slug)?slug:null}
const coins=(c:number)=>[Math.floor(c/10000)?Math.floor(c/10000)+'g':'',Math.floor((c%10000)/100)?Math.floor((c%10000)/100)+'s':'',c%100?c%100+'c':''].filter(Boolean).join(' ')||'0c';
const same=(a:string|null|undefined,b:string|null|undefined)=>(a??'').trim().toLowerCase()===(b??'').trim().toLowerCase();

export function ForeverDbRecipe({recipe,open,archiveProfession,professionQuestRows,onNavigate}:{recipe:Pick<LiveRecipe,"id"|"name">&Partial<Pick<LiveRecipe,"professionId"|"craftedItemId"|"reagents">>;open:boolean;archiveProfession?:string;professionQuestRows?:RecipeQuestRow[];onNavigate?:()=>void}){
 const t=useTranslation();
 const [result,setResult]=useState<Result|null>(null),[error,setError]=useState(false),[busy,setBusy]=useState(false),[retry,setRetry]=useState(0);
 const slug=archiveProfession??(recipe.professionId===undefined?null:professionSlug(recipe.professionId));
 const archive=useProfessionQuestArchive(slug,open&&professionQuestRows===undefined);
 const quests=matchRecipeQuests(professionQuestRows??archive.rows,recipe.id,recipe.name);
 useEffect(()=>{if(!open||!slug)return;const controller=new AbortController();setBusy(true);setResult(null);setError(false);
  fetch('/__everpath/foreverdb-recipe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug,spellId:recipe.id,name:recipe.name}),signal:controller.signal})
   .then(async r=>{if(!r.ok)throw Error();return r.json() as Promise<Result>})
   .then(j=>{if(!controller.signal.aborted)setResult(j)}).catch(()=>{if(!controller.signal.aborted)setError(true)})
   .finally(()=>{if(!controller.signal.aborted)setBusy(false)});return()=>controller.abort();
 },[open,slug,recipe.id,recipe.name,retry]);
 const saved=result?.found?result.recipe:null;
 const sources=saved?.sources??[],scrolls=saved?.scrolls??[];
 const questSources=sources.filter(s=>s.type==='quest');
 const otherSources=sources.filter(s=>s.type!=='quest');
 // Deduplicate only the same documented identity and faction; the offline
 // reference can supply a separate faction or cost when the provider does not.
 const vendors=acquisition.records.filter(s=>s.recipeId===recipe.id&&!otherSources.some(v=>v.type==='vendor'&&same(v.name,s.npc)&&same(v.faction,s.faction)&&same(v.zone,s.zone)&&((s.currency==='favor'&&v.costs?.some(c=>c.amount===s.price&&/favor/i.test(c.name)))||(s.currency!=='favor'&&v.priceCopper===s.price))));
 const linkedQuests=quests.filter(q=>!questSources.some(s=>s.id===q.id));
 const typeName=(type:string|null)=>type==='trainer'?t('Trainer','Eğitmen','Lehrer'):type==='vendor'?t('Vendor','Satıcı','Händler'):type==='quest'?t('Quest','Görev','Quest'):type==='drop'?t('Drop','Düşen tarif','Beute'):t('Learning source','Öğrenme kaynağı','Lernquelle');
 const hasSources=Boolean(sources.length||scrolls.length||vendors.length||linkedQuests.length);
 const differs=Boolean((saved?.makes&&recipe.craftedItemId&&saved.makes.id!==recipe.craftedItemId)||(saved?.reagents?.length&&recipe.reagents?.length&&(saved.reagents.length!==recipe.reagents.length||saved.reagents.some(m=>!recipe.reagents!.some(r=>r.itemId===m.id&&r.quantity===m.count)))));
 if(!open)return null;
 // Empty successful lookups are not a player-facing source. Only real records,
 // availability warnings, and actual request failures/loading are shown.
 if(!hasSources&&!busy&&!error&&!differs)return null;
 const sourceRow=(s:Source,i:number)=>{
  const quest=s.type==='quest'?quests.find(q=>q.id===s.id):undefined;
  const meta=[s.faction??quest?.faction,s.zone??quest?.zone,quest?.requiredLevel!=null?t('Min. level','Min. seviye','Mindeststufe')+' '+quest.requiredLevel:null,s.priceCopper!==null&&(s.priceCopper>0||!s.costs?.length)?coins(s.priceCopper):null,...(s.costs??[]).map(c=>c.amount+' '+c.name)].filter(Boolean);
  const href=s.type==='quest'&&s.id?'#/quests/'+s.id:undefined;
  const targets=(s.atlasTargets??[]).filter(a=>localAtlasZones.some(z=>z.name.toLowerCase()===a.zone.toLowerCase()));
  return <li key={i}><div className="ep-recipe-source-row-head"><span className="ep-recipe-method">{typeName(s.type)}</span>{href?<a href={href} onClick={onNavigate}><strong>{s.name??quest?.name??typeName(s.type)}</strong><ChevronRight size={14}/></a>:<strong>{s.name??typeName(s.type)}</strong>}</div>{meta.length>0&&<small>{meta.join(' · ')}</small>}{!s.seenInForever&&<small>{t('Reference · verify in Forever','Referans · Forever’da doğrula','Referenz · in Forever prüfen')}</small>}{targets.map((a,j)=>{const location=recipeAtlasHref(a);return location?<a className="ep-recipe-source-location" key={a.id+':'+j} href={location} onClick={onNavigate}><MapPin size={13}/>{t('Atlas location','Atlas konumu','Atlas-Ort')}: {a.zone}</a>:null})}</li>;
 };
 return <section className="ep-recipe-learning" aria-label={t('How to learn','Nasıl öğrenilir','So lernst du es')}>
  <h3>{t('How to learn','Nasıl öğrenilir','So lernst du es')}</h3>
  {busy&&<p role="status">{t('Loading learning sources…','Öğrenme kaynakları yükleniyor…','Lernquellen werden geladen…')}</p>}
  {error&&<p role="status">{t('Learning sources temporarily unavailable.','Öğrenme kaynaklarına şu an erişilemiyor.','Lernquellen vorübergehend nicht verfügbar.')} <button type="button" onClick={()=>setRetry(n=>n+1)}>{t('Retry','Tekrar dene','Erneut versuchen')}</button></p>}
  {saved?.speculation&&hasSources&&<p className="ep-recipe-learning-note">{t('Reference data; verify in game.','Referans veri; oyunda doğrula.','Referenzdaten; im Spiel prüfen.')}</p>}
  {(otherSources.length>0||vendors.length>0)&&<ul className="ep-recipe-source-list">{otherSources.map(sourceRow)}{vendors.map((s,i)=><li key={'local-'+i}><div className="ep-recipe-source-row-head"><span className="ep-recipe-method">{typeName('vendor')}</span><strong>{s.npc}</strong></div><small>{[s.faction,s.zone,s.location,t('Skill','Beceri','Fertigkeit')+' '+s.skill].filter(Boolean).join(' · ')}</small><small>{[s.currency==='favor'?s.price+' Merchant’s Favor':coins(s.price),s.rep&&s.rep!=='none'?s.rep:null,s.bind==='bop'?'Bind on Pickup':null].filter(Boolean).join(' · ')}</small><small>{t('Reference · verify in Forever','Referans · Forever’da doğrula','Referenz · in Forever prüfen')}</small></li>)}</ul>}
  {(questSources.length>0||linkedQuests.length>0)&&<><h4>{t('Quest sources','Görev kaynakları','Questquellen')}</h4><ul className="ep-recipe-source-list">{questSources.map(sourceRow)}{linkedQuests.map(q=><li key={q.id}><div className="ep-recipe-source-row-head"><a href={'#/quests/'+q.id} onClick={onNavigate}><strong>{q.name}</strong><ChevronRight size={14}/></a></div><small>{[q.faction,q.zone,q.requiredLevel!==null?t('Min. level','Min. seviye','Mindeststufe')+' '+q.requiredLevel:null].filter(Boolean).join(' · ')}</small><small>{t('Recorded recipe association · verify the reward in game','Kayıtlı tarif bağlantısı · ödülü oyunda doğrula','Erfasste Rezeptverknüpfung · Belohnung im Spiel prüfen')}</small></li>)}</ul></>}
  {scrolls.length>0&&<><h4>{t('Recipe scrolls','Tarif parşömenleri','Rezeptrollen')}</h4><ul className="ep-recipe-source-list">{scrolls.map(item=><li key={item.id}><a href={'#/items/'+item.id} onClick={onNavigate}><strong>{item.name}</strong><ChevronRight size={14}/></a></li>)}</ul></>}
  {differs&&<p className="ep-recipe-learning-note">{t('Archived recipe items differ from the displayed crafting data. Quantities are not combined.','Arşivdeki tarif eşyaları gösterilen üretim verisinden farklı. Miktarlar birleştirilmez.','Archivierte Rezeptgegenstände weichen von den angezeigten Herstelldaten ab. Mengen werden nicht zusammengeführt.')}</p>}
 </section>;
}
