import {useTranslation} from '../lib/language';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Search,X,BookOpen,Hammer,ArrowRight} from 'lucide-react';
import {liveRecipeData} from '../data/recipes-imported';
import mountReference from '../data/mount-acquisition-reference.json';
import {mountData} from '../data/mounts-imported';
import {matchesSearch,saveSearchDestination,SEARCH_EVENT,type SearchDestination} from '../lib/site-search';
import {useDialogFocus} from '../lib/dialog-focus';
import {GriffinMark} from './GriffinMark';

type Result=SearchDestination & {meta:string};
const pages:Result[]=[
 {kind:'page',page:'home',id:1,name:'Home',query:'',meta:'Page'},
 {kind:'page',page:'professions',id:2,name:'Professions',query:'',meta:'Page'},
 {kind:'page',page:'mounts',id:4,name:'Mount Explorer',query:'',meta:'Page'},
 {kind:'page',page:'story',id:5,name:'Our Story',query:'',meta:'Page'},
 {kind:'page',page:'dungeons',id:7,name:'Dungeons & Raids',query:'',meta:'Bosses · Loot · Zindanlar ve baskınlar'},
 {kind:'page',page:'atlas',id:6,name:'Living Atlas',query:'',meta:'Quests · NPCs · Gathering · Field journal'}
];
function makeIndex():Result[]{
 const professions=new Map(liveRecipeData.professions.map(p=>[p.id,p.name]));
 return [
  ...pages,
  {kind:'page' as const,page:'mounts' as const,id:269671,name:mountReference.name,query:mountReference.name,meta:'Mount acquisition guide · requirements / vendor / price'},
  ...Array.from(new Map(liveRecipeData.recipes.flatMap(r=>r.reagents.map(m=>[m.itemId,{kind:'material' as const,page:'professions' as const,id:m.itemId,name:m.name,query:m.name,professionId:r.professionId,meta:'Material · recipes that use it'}] as const))).values()),
  ...liveRecipeData.professions.map(p=>({kind:'profession' as const,page:'professions' as const,id:p.id,name:p.name,query:p.name,professionId:p.id,meta:'Profession'})),
  ...liveRecipeData.recipes.map(r=>({kind:'recipe' as const,page:'professions' as const,id:r.id,name:r.name,query:r.name,professionId:r.professionId,meta:`Recipe · ${professions.get(r.professionId)||'Profession'}`})),
  ...mountData.mounts.map(m=>({kind:'mount' as const,page:'mounts' as const,id:m.id,name:m.name,query:m.name,meta:'Mount'}))
 ];
}
const catalog=makeIndex();
function ResultIcon({kind}:{kind:Result['kind']}){if(kind==='mount')return <GriffinMark size={22}/>;if(kind==='recipe'||kind==='profession')return <Hammer size={18}/>;return <BookOpen size={18}/>;}
export function SiteSearch({open,onClose,navigate}:{open:boolean;onClose:()=>void;navigate:(p:SearchDestination['page'])=>void}){
 const t=useTranslation();
 const pageLabel=(r:Result)=>r.kind==='page'&&r.id<10?({home:t('Home','Ana sayfa','Startseite'),professions:t('Professions','Meslekler','Berufe'),mounts:t('Mount Explorer','Binekler','Reittiere'),story:t('Our Story','Hikâyemiz','Unsere Geschichte'),dungeons:t('Dungeons & Raids','Zindanlar ve baskınlar','Dungeons & Schlachtzüge'),atlas:t('Living Atlas','Yaşayan Atlas','Lebender Atlas')} as Record<string,string>)[r.page]??r.name:r.name;
 const dialog=useRef<HTMLElement>(null);useDialogFocus(dialog,open,onClose);
 const [query,setQuery]=useState('');const [active,setActive]=useState(0);const input=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(!open)return;setActive(0);input.current?.focus();const handler=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();onClose();}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[open]);
 const results=useMemo(()=>{const q=query.trim();if(!q)return pages;return catalog.filter(r=>matchesSearch(r.name,q)||matchesSearch(r.meta,q)||matchesSearch(pageLabel(r),q)).sort((a,b)=>{
  const startA=matchesSearch(a.name.slice(0,q.length),q)?0:1;const startB=matchesSearch(b.name.slice(0,q.length),q)?0:1;return startA-startB||a.name.localeCompare(b.name);
 }).slice(0,40)},[query,t]);
 const select=(r:Result)=>{saveSearchDestination(r);navigate(r.page);onClose();setQuery('');window.dispatchEvent(new CustomEvent(SEARCH_EVENT,{detail:r}));};
 if(!open)return null;
 return <div className="ep-global-search-shade" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
  <section ref={dialog} className="ep-global-search" role="dialog" aria-modal="true" aria-label={t("Search all of Everpath","Everpath genelinde ara","Ganz Everpath durchsuchen")}>
   <div className="ep-global-search__input"><Search size={22}/><input ref={input} value={query} onChange={e=>{setQuery(e.target.value);setActive(0)}} onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setActive(i=>Math.max(0,Math.min(results.length-1,i+1)))}if(e.key==='ArrowUp'){e.preventDefault();setActive(i=>Math.max(0,i-1))}if(e.key==='Enter'&&results[active]){e.preventDefault();select(results[active])}}} placeholder={t("Search recipes, materials, mounts…","Tarif, malzeme, binek ara…","Rezepte, Materialien, Reittiere suchen…")} aria-label={t("Search all Everpath content","Tüm Everpath içeriğinde ara","Alle Everpath-Inhalte durchsuchen")}/><button onClick={onClose} aria-label={t("Close site search","Aramayı kapat","Suche schließen")}><X size={20}/></button></div>
   <p className="ep-global-search__caption">{query.trim()?t(`${results.length} matching results (up to 40)`,`${results.length} eşleşen sonuç (en fazla 40)`,`${results.length} Treffer (bis zu 40)`):t("Explore Everpath pages","Everpath sayfalarını keşfet","Everpath-Seiten entdecken")} · {t('↑ ↓ Navigate · Enter Open · Esc Close','↑ ↓ Gezin · Enter Aç · Esc Kapat','↑ ↓ Navigieren · Enter Öffnen · Esc Schließen')}</p>
   <div className="ep-global-search__results" role="listbox" aria-label={t("Search results","Arama sonuçları","Suchergebnisse")}>{results.length?results.map((r,i)=><button type="button" role="option" aria-selected={active===i} key={`${r.kind}:${r.id}`} className={active===i?'is-active':''} onMouseEnter={()=>setActive(i)} onClick={()=>select(r)}><span className="ep-global-search__icon"><ResultIcon kind={r.kind}/></span><span className="ep-global-search__result-text"><strong>{pageLabel(r)}</strong><small>{r.meta}</small></span><ArrowRight size={15}/></button>):<div className="ep-global-search__empty">{t("Nothing found. Try an item name, profession or collection category.","Sonuç bulunamadı. Bir eşya adı, meslek veya koleksiyon kategorisi dene.","Nichts gefunden. Versuche einen Gegenstandsnamen, Beruf oder eine Sammlungskategorie.")}</div>}</div>
   <div className="ep-global-search__foot">{t("Searches imported Blizzard catalogs and Everpath tools on this device. No personal data is sent to an external search service.","Bu cihazdaki Blizzard katalogları ve Everpath araçlarında arar. Harici arama hizmetine kişisel veri gönderilmez.","Durchsucht importierte Blizzard-Kataloge und Everpath-Werkzeuge auf diesem Gerät. Keine personenbezogenen Daten werden an externe Suchdienste gesendet.")}</div>
  </section>
 </div>
}
