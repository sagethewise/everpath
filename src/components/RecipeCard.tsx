import {type SkillRecord} from '../lib/profession-skills';
import {MaterialLeads} from './MaterialLeads';
import {useTranslation} from '../lib/language';
// Everpath v1.7 unified
import {useCollection} from '../lib/collection';
import {AcquisitionInsight} from './AcquisitionInsight';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Package,Plus,MapPin,X,ArrowUpRight} from 'lucide-react';
import {itemIcon} from '../data/material-media';
import {canPlanReal} from '../lib/real-crafting.mjs';
import type {LiveRecipe} from '../data/recipes-imported';
import acquisition from '../data/recipe-acquisition.json';
import {ForeverDbRecipe} from './ForeverDbRecipe';
import {MaterialPriceOverview} from './MaterialPriceOverview';

/** Fixed-size recipe tile; full details render in a portal so the grid never reflows. */
export function RecipeCard({recipe,onAdd,onFind,skillInfo,currentSkill=1,productIcon}:{recipe:LiveRecipe;skillInfo?:SkillRecord;currentSkill?:number;productIcon?:string|null;onAdd:(quantity?:number)=>void;onFind:(id:number,name:string)=>void}){
 const t=useTranslation();
 const saved=useCollection('recipe');
 const [open,setOpen]=useState(false),[crafts,setCrafts]=useState(1);
 const triggerRef=useRef<HTMLButtonElement>(null);
 const dialogRef=useRef<HTMLDivElement>(null);
 const canCraft=canPlanReal(recipe);
 const preview=canCraft?recipe.reagents.slice(0,4):[];
 const outputIcon=recipe.craftedItemId?(itemIcon(recipe.craftedItemId)||productIcon):null;
 const required=skillInfo?skillInfo.required:recipe.skillRequirement;const [iconFailed,setIconFailed]=useState(false);
 const modalTitle=`recipe-modal-title-${recipe.id}`;

 useEffect(()=>{
  if(!open)return;
  const previousOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  const dialog=dialogRef.current;
  dialog?.querySelector<HTMLButtonElement>('.ep-recipe-modal__close')?.focus();
  const handleKey=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.stopPropagation();setOpen(false);return;}
   if(event.key!=='Tab'||!dialog)return;
   const focusable=Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),[tabindex]:not([tabindex="-1"])'));
   if(focusable.length===0)return;
   const first=focusable[0],last=focusable[focusable.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  };
  document.addEventListener('keydown',handleKey,true);
  return ()=>{document.body.style.overflow=previousOverflow;document.removeEventListener('keydown',handleKey,true);triggerRef.current?.focus();};
 },[open]);
 const find=(id:number,name:string)=>{setOpen(false);onFind(id,name)};
 return <article className="ep-recipe-tile">
  <button ref={triggerRef} type="button" className="ep-recipe-tile__header" aria-haspopup="dialog" onClick={()=>setOpen(true)} aria-label={`View details for ${recipe.name}`}>
   <span className="ep-recipe-tile__product">{outputIcon&&!iconFailed?<img src={outputIcon} alt="" loading="lazy" onError={()=>setIconFailed(true)}/>:<Package size={23} aria-hidden="true"/>}</span>
   <span className="ep-recipe-tile__title"><strong>{recipe.name}</strong><small>{required!==null?`${t('Required skill','Gerekli beceri','Benötigte Fertigkeit')} ${required}`:(skillInfo?.source==="conflict"?t("Conflicting requirements","Çelişkili gereksinimler","Widersprüchliche Anforderungen"):t("Skill requirement unavailable","Beceri gereksinimi bilinmiyor","Fertigkeitsanforderung unbekannt"))} · {recipe.tierName}</small><small>{required!==null?(required<=currentSkill?t('Skill requirement met','Beceri gereksinimi karşılanıyor','Fertigkeitsanforderung erfüllt'):t('Higher skill required','Daha yüksek beceri gerekli','Höhere Fertigkeit nötig')):t('Requirement not documented','Gereksinim belgelenmemiş','Anforderung nicht dokumentiert')}</small></span>
   <ArrowUpRight className="ep-recipe-tile__chevron" size={19} aria-hidden="true"/>
  </button>
  <div className="ep-recipe-tile__preview" aria-label={t("Material preview","Malzeme önizlemesi","Materialvorschau")}>
   {canCraft?<><div className="ep-recipe-tile__icons">{preview.map(m=><span className="ep-recipe-material-icon" key={m.itemId} title={`${m.name} × ${m.quantity}`} aria-label={`${m.name} × ${m.quantity}`}>
    {itemIcon(m.itemId)?<img src={itemIcon(m.itemId)!} alt="" loading="lazy" onError={()=>setIconFailed(true)}/>:<Package size={18} aria-hidden="true"/>}
    <small>×{m.quantity}</small>
   </span>)}</div><span className="ep-recipe-tile__count">{recipe.reagents.length} {t('materials','malzeme','Materialien')}{recipe.reagents.length>4?' · +'+(recipe.reagents.length-4):''}</span></>:<span className="ep-recipe-tile__unavailable">{t("Materials not confirmed","Malzemeler doğrulanmadı","Materialien nicht bestätigt")}</span>}
  </div>
  {open&&createPortal(<div className="ep-recipe-modal__backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}>
   <div ref={dialogRef} className="ep-recipe-modal" role="dialog" aria-modal="true" aria-labelledby={modalTitle}>
    <div className="ep-recipe-modal__top"><span className="ep-recipe-modal__kicker">BLIZZARD RECIPE · {recipe.tierName}</span><button type="button" className="ep-recipe-modal__close" onClick={()=>setOpen(false)} aria-label={t("Close recipe details","Tarif detaylarını kapat","Rezeptdetails schließen")}><X size={21}/></button></div>
    <div className="ep-recipe-modal__body">
     <div className="ep-recipe-modal__heading"><span className="ep-recipe-modal__product">{outputIcon&&!iconFailed?<img src={outputIcon} alt="" onError={()=>setIconFailed(true)}/>:<Package size={27}/>}</span><div><h2 id={modalTitle}>{recipe.name}</h2><p>{recipe.category||t("Crafting recipe","Üretim tarifi","Herstellungsrezept")} · {required!==null?`${t('Required skill','Gerekli beceri','Benötigte Fertigkeit')} ${required}`:(skillInfo?.source==="conflict"?t("Conflicting requirements","Çelişkili gereksinimler","Widersprüchliche Anforderungen"):t("Skill requirement unavailable","Beceri gereksinimi bilinmiyor","Fertigkeitsanforderung unbekannt"))}</p></div></div>
     <div className="ep-recipe-tile__metadata"><span>Blizzard recipe #{recipe.id}</span>{skillInfo&&skillInfo.source!=="unknown"&&<span>{t("Requirement source","Gereksinim kaynağı","Anforderungsquelle")}: {skillInfo.source} {skillInfo.source.includes("Efficient Games")&&<a href="https://github.com/JIVESCORP/eg-link-output-wowf" target="_blank" rel="noreferrer">Data from Efficient Games · CC BY 4.0</a>}</span>}<span>{t("Skill-up thresholds shown only when documented","Beceri artışı eşikleri yalnızca belgelenmişse gösterilir","Farbschwellen nur bei dokumentierten Daten")}</span></div>
     <label className="ep-craft-quantity">{t("Crafts to calculate","Hesaplanacak üretim sayısı","Herstellungsmenge berechnen")}<input aria-label={`Craft quantity for ${recipe.name}`} type="number" min={1} max={999} value={crafts} onChange={e=>setCrafts(Math.max(1,Math.min(999,Number(e.target.value)||1)))}/></label><h3>{t("Required materials","Gerekli malzemeler","Benötigte Materialien")}</h3>
     {canCraft?<ul className="ep-recipe-tile__materials">{recipe.reagents.map(m=><li key={m.itemId}>
       <span className="ep-recipe-tile__material-name">{itemIcon(m.itemId)?<img src={itemIcon(m.itemId)!} alt="" width="34" height="34" loading="lazy" onError={e=>{e.currentTarget.style.visibility='hidden'}}/>:<span className="ep-recipe-material-icon ep-recipe-material-icon--fallback"><Package size={17}/></span>}<span>{m.name}</span></span>
       <strong>×{m.quantity*crafts}</strong><button type="button" className="ep-find-inline" onClick={()=>find(m.itemId,m.name)} aria-label={`Find ${m.name}`}><MapPin size={14}/> {t("Find","Bul","Finden")}</button>
     </li>)}</ul>:<p className="ep-recipe-tile__unavailable">{recipe.status==='unavailable'?t("Recipe details unavailable","Tarif detayları mevcut değil","Rezeptdetails nicht verfügbar"):t("Ingredient quantities not confirmed","Malzeme miktarları doğrulanmadı","Materialmengen nicht bestätigt")}</p>}
     {canCraft&&<MaterialPriceOverview recipeId={recipe.id} crafts={crafts} items={recipe.reagents.map(m=>({itemId:m.itemId,name:m.name,quantity:m.quantity*crafts}))}/>}
     {canCraft&&<section><h3>{t("Material sources","Malzeme kaynakları","Materialquellen")}</h3>{recipe.reagents.map(m=><MaterialLeads key={m.itemId} id={m.itemId} name={m.name}/>)}</section>}<AcquisitionInsight entityType="item" id={recipe.craftedItemId} heading={t("Crafted item · documented sources","Üretilen eşya · belgelenmiş kaynaklar","Hergestellter Gegenstand · dokumentierte Quellen")}/><button type="button" className="ep-collect-inline" aria-pressed={saved.has('wishlist',recipe.id)} onClick={()=>saved.toggle('wishlist',recipe.id)}>{saved.has('wishlist',recipe.id)?t("♥ Saved to recipe wishlist","♥ Tarif istek listesine kaydedildi","♥ Auf Rezeptwunschliste gespeichert"):t("♡ Save recipe to wishlist","♡ Tarifi istek listesine ekle","♡ Rezept auf Wunschliste setzen")}</button><p className="ep-recipe-tile__source">{t("Blizzard supplies the recipe and material records. The panel below checks ForeverDB for trainers and recipe-scroll vendors, quests or drops where documented.","Tarif ve malzeme verileri Blizzard kaynaklıdır. Aşağıdaki panel belgelenmiş eğitmen, tarif satıcısı, görev ve düşen eşya kayıtlarını ForeverDB üzerinden kontrol eder.","Blizzard liefert Rezept- und Materialdaten. Der folgende Bereich prüft ForeverDB auf dokumentierte Lehrer, Rezepthändler, Quests und Beute.")}</p>
    {acquisition.records.some(s=>s.recipeId===recipe.id)&&<section className="ep-fdb-panel"><strong>{t("Recipe vendors · documented records","Tarif satıcıları · belgelenmiş kayıtlar","Rezepthändler · dokumentierte Einträge")}</strong><ul className="ep-fdb-panel__sources">{acquisition.records.filter(s=>s.recipeId===recipe.id).map((s,i)=><li key={i}><strong>{s.npc} · {s.faction}</strong><span>{s.zone} · {s.location} · Skill {s.skill}</span><span>{s.currency==='favor'?s.price+' Merchant’s Favor':(s.price/10000)+' gold'}{s.rep&&s.rep!=='none'?' · '+s.rep:''}{s.bind==='bop'?' · Bind on Pickup':''}</span><small>Source checked {s.checkedAt}</small></li>)}</ul><details><summary>{t("References","Referanslar","Referenzen")}</summary>{[...new Set(acquisition.records.filter(s=>s.recipeId===recipe.id).map(s=>s.source))].map(url=><p key={url}><a href={url} target="_blank" rel="noreferrer">{new URL(url).hostname}</a></p>)}</details></section>}<ForeverDbRecipe recipe={recipe} open={open}/></div><div className="ep-recipe-modal__footer">{recipe.craftedItemId&&<a className="ep-ah-recipe-link" href="#/auction" onClick={()=>{try{sessionStorage.setItem('everpath:auction-search',String(recipe.craftedItemId))}catch{}setOpen(false)}}>{t("Check crafted item on Auction House ↗","Ürünü müzayedede incele ↗","Gegenstand im Auktionshaus prüfen ↗")}</a>}<button type="button" className="ep-recipe-modal__cancel" onClick={()=>setOpen(false)}>{t("Close","Kapat","Schließen")}</button>{canCraft&&<button type="button" className="ep-recipe-tile__add" onClick={()=>{onAdd(crafts);setOpen(false)}}><Plus size={17}/> {t("Add to shopping list","Alışveriş listesine ekle","Zur Einkaufsliste hinzufügen")}</button>}</div>
   </div>
  </div>,document.body)}
 </article>;
}
