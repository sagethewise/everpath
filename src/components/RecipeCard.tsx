import {type SkillRecord} from '../lib/profession-skills';
import {useTranslation} from '../lib/language';
// Everpath v1.7 unified
import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Package,Plus,X,ArrowUpRight} from 'lucide-react';
import {itemIcon} from '../data/material-media';
import {canPlanReal} from '../lib/real-crafting.mjs';
import type {LiveRecipe} from '../data/recipes-imported';

const RecipeModalBody=lazy(()=>import('./RecipeModalBody').then(m=>({default:m.RecipeModalBody})));

/** Fixed-size recipe tile; full details render in a portal so the grid never reflows. */
export function RecipeCard({recipe,onAdd,onFind,skillInfo,currentSkill=1,productIcon}:{recipe:LiveRecipe;skillInfo?:SkillRecord;currentSkill?:number;productIcon?:string|null;onAdd:(quantity?:number)=>void;onFind:(id:number,name:string)=>void}){
 const t=useTranslation();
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
   <span className="ep-recipe-tile__product">{outputIcon&&!iconFailed?<img decoding="async" src={outputIcon} alt="" loading="lazy" onError={()=>setIconFailed(true)}/>:<Package size={23} aria-hidden="true"/>}</span>
   <span className="ep-recipe-tile__title"><strong>{recipe.name}</strong><small>{required!==null?`${t('Required skill','Gerekli beceri','Benötigte Fertigkeit')} ${required}`:t("Skill requirement unavailable","Beceri gereksinimi bilinmiyor","Fertigkeitsanforderung unbekannt")} · {recipe.tierName}</small><small>{required!==null?(required<=currentSkill?t('Skill requirement met','Beceri gereksinimi karşılanıyor','Fertigkeitsanforderung erfüllt'):t('Higher skill required','Daha yüksek beceri gerekli','Höhere Fertigkeit nötig')):t('Requirement not documented','Gereksinim belgelenmemiş','Anforderung nicht dokumentiert')}</small></span>
   <ArrowUpRight className="ep-recipe-tile__chevron" size={19} aria-hidden="true"/>
  </button>
  <div className="ep-recipe-tile__preview" aria-label={t("Material preview","Malzeme önizlemesi","Materialvorschau")}>
   {canCraft?<><div className="ep-recipe-tile__icons">{preview.map(m=><span className="ep-recipe-material-icon" key={m.itemId} title={`${m.name} × ${m.quantity}`} aria-label={`${m.name} × ${m.quantity}`}>
    {itemIcon(m.itemId)?<img decoding="async" src={itemIcon(m.itemId)!} alt="" loading="lazy" onError={()=>setIconFailed(true)}/>:<Package size={18} aria-hidden="true"/>}
    <small>×{m.quantity}</small>
   </span>)}</div><span className="ep-recipe-tile__count">{recipe.reagents.length} {t('materials','malzeme','Materialien')}{recipe.reagents.length>4?' · +'+(recipe.reagents.length-4):''}</span></>:<span className="ep-recipe-tile__unavailable">{t("Materials not confirmed","Malzemeler doğrulanmadı","Materialien nicht bestätigt")}</span>}
  </div>
  {open&&createPortal(<div className="ep-recipe-modal__backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}>
   <div ref={dialogRef} className="ep-recipe-modal" role="dialog" aria-modal="true" aria-labelledby={modalTitle}>
    <div className="ep-recipe-modal__top"><span className="ep-recipe-modal__kicker">BLIZZARD RECIPE · {recipe.tierName}</span><button type="button" className="ep-recipe-modal__close" onClick={()=>setOpen(false)} aria-label={t("Close recipe details","Tarif detaylarını kapat","Rezeptdetails schließen")}><X size={21}/></button></div>
    <Suspense fallback={<div className="ep-recipe-modal__body" role="status"><h2 id={modalTitle}>{recipe.name}</h2><p>{t('Loading recipe details…','Tarif detayları yükleniyor…','Rezeptdetails werden geladen…')}</p></div>}><RecipeModalBody recipe={recipe} skillInfo={skillInfo} required={required} crafts={crafts} setCrafts={setCrafts} canCraft={canCraft} outputIcon={outputIcon} iconFailed={iconFailed} setIconFailed={setIconFailed} modalTitle={modalTitle} find={find}/></Suspense><div className="ep-recipe-modal__footer">{recipe.craftedItemId&&<a className="ep-ah-recipe-link" href="#/auction" onClick={()=>{try{sessionStorage.setItem('everpath:auction-search',String(recipe.craftedItemId))}catch{}setOpen(false)}}>{t("Check crafted item on Auction House ↗","Ürünü müzayedede incele ↗","Gegenstand im Auktionshaus prüfen ↗")}</a>}<button type="button" className="ep-recipe-modal__cancel" onClick={()=>setOpen(false)}>{t("Close","Kapat","Schließen")}</button>{canCraft&&<button type="button" className="ep-recipe-tile__add" onClick={()=>{onAdd(crafts);setOpen(false)}}><Plus size={17}/> {t("Add to shopping list","Alışveriş listesine ekle","Zur Einkaufsliste hinzufügen")}</button>}</div>
   </div>
  </div>,document.body)}
 </article>;
}
