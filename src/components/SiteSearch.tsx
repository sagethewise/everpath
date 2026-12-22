import {npcPlace} from '../lib/npc-place.mjs';
import {dungeonPath} from '../lib/dungeon-path.mjs';
import {goTo} from '../lib/route';
import {useTranslation} from '../lib/language';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Search,X,BookOpen,Hammer,ArrowRight,ScrollText,Swords,Sparkles,Package} from 'lucide-react';
import {matchesSearch,saveSearchDestination,SEARCH_EVENT,type SearchDestination} from '../lib/site-search';
import {useDialogFocus} from '../lib/dialog-focus';
import {GriffinMark} from './GriffinMark';

type Result=SearchDestination & {meta:string;archive?:boolean;detailed?:boolean;coverage?:string};
type ArchiveResult={kind:'quest'|'npc'|'spell'|'item'|'dungeon'|'raid';id:string;name:string;context:string;detailed:boolean;coverage:string};
const pages:Result[]=[
 {kind:'page',page:'home',id:1,name:'Home',query:'',meta:'Page'},
 {kind:'page',page:'professions',id:2,name:'Professions',query:'',meta:'Page'},
 {kind:'page',page:'mounts',id:4,name:'Mount Explorer',query:'',meta:'Page'},
 {kind:'page',page:'story',id:5,name:'Our Story',query:'',meta:'Page'},
 {kind:'page',page:'dungeons',id:7,name:'Dungeons & Raids',query:'',meta:'Bosses · Loot · Zindanlar ve baskınlar'},
 {kind:'page',page:'item-catalogue',id:8,name:'Item Catalogue',query:'',meta:'Items · Eşyalar · Gegenstände'},
 {kind:'page',page:'spell-catalogue',id:9,name:'Spell Catalogue',query:'',meta:'Spells · Yetenekler · Zauber'},
 {kind:'page',page:'atlas',id:6,name:'Living Atlas',query:'',meta:'Quests · NPCs · Gathering · Field journal'}
];
let catalogPromise:Promise<Result[]>|undefined;
/** The recipe, material and mount names are only downloaded once somebody types a search. */
function loadCatalog(){
 if(!catalogPromise)catalogPromise=import('../lib/search-catalog').then(m=>[...pages,...m.catalog]).catch(error=>{catalogPromise=undefined;throw error});
 return catalogPromise;
}
function ResultIcon({kind}:{kind:Result['kind']}){if(kind==='quest')return <ScrollText size={18}/>;if(kind==='spell')return <Sparkles size={18}/>;if(kind==='item')return <Package size={18}/>;if(kind==='raid'||kind==='dungeon')return <Swords size={18}/>;if(kind==='mount')return <GriffinMark size={22}/>;if(kind==='recipe'||kind==='profession')return <Hammer size={18}/>;return <BookOpen size={18}/>;}
/** Opens the zone or dungeon where the NPC is; without a saved place, the Atlas searches every zone. */
async function openNpc(id:number,name:string,fallback:string){
 let href=fallback;
 try{
  const [reply,{placeLink}]=await Promise.all([fetch('/__everpath/npc-catalogue-detail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id}),signal:AbortSignal.timeout(4000)}),import('./ItemSources')]);
  if(reply.ok){const {npc}=await reply.json();if(npc?.id===id)href=placeLink(npcPlace(npc),name)??fallback}
 }catch{/* The search across every zone still works. */}
 goTo(href);window.scrollTo(0,0);
}
export function SiteSearch({open,onClose,navigate}:{open:boolean;onClose:()=>void;navigate:(p:SearchDestination['page'])=>void}){
 const t=useTranslation();
 const pageLabel=(r:Result)=>r.kind==='page'&&r.id<10?({'item-catalogue':t('Item Catalogue','Eşya Kataloğu','Gegenstandskatalog'),'spell-catalogue':t('Spell Catalogue','Yetenek Kataloğu','Zauberkatalog'),home:t('Home','Ana sayfa','Startseite'),professions:t('Professions','Meslekler','Berufe'),mounts:t('Mount Explorer','Binekler','Reittiere'),story:t('Our Story','Hikâyemiz','Unsere Geschichte'),dungeons:t('Dungeons & Raids','Zindanlar ve baskınlar','Dungeons & Schlachtzüge'),atlas:t('Living Atlas','Yaşayan Atlas','Lebender Atlas')} as Record<string,string>)[r.page]??r.name:r.name;
 const dialog=useRef<HTMLElement>(null);useDialogFocus(dialog,open,onClose);
 const [query,setQuery]=useState('');const [active,setActive]=useState(0);const input=useRef<HTMLInputElement>(null);
 const [archive,setArchive]=useState<{query:string;results:ArchiveResult[];status:string}>({query:'',results:[],status:'idle'});
 const term=query.trim();const [npcMode,setNpcMode]=useState(false);
 useEffect(()=>{if(!open||term.length<2||term.length>80)return;const ctrl=new AbortController();setArchive({query:term,results:[],status:'loading'});const timer=window.setTimeout(()=>{fetch(npcMode?'/__everpath/npc-catalogue':'/__everpath/archive-search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(npcMode?{search:term,limit:24}:{query:term}),signal:ctrl.signal}).then(async r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).then(v=>{if(!ctrl.signal.aborted)setArchive({query:term,results:npcMode&&v.source==='supabase-archive'&&Array.isArray(v.rows)?v.rows.map((n:{id:number;name:string;roles:string[]})=>({kind:'npc' as const,id:String(n.id),name:n.name,context:'',detailed:false,coverage:'indexed'})):Array.isArray(v.results)?v.results:[],status:v.status==='available'||npcMode&&v.source==='supabase-archive'?'available':'unavailable'})}).catch(()=>{if(!ctrl.signal.aborted)setArchive({query:term,results:[],status:'unavailable'})})},300);return()=>{window.clearTimeout(timer);ctrl.abort()}},[open,term,npcMode]);
 const archiveStatus=term.length>=2&&term.length<=80?(archive.query===term?archive.status:'loading'):'idle';
 useEffect(()=>{if(!open)return;setActive(0);input.current?.focus();const handler=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();onClose();}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[open]);
 const [catalog,setCatalog]=useState<Result[]>(pages),hasTerm=open&&term.length>0;
 useEffect(()=>{if(!hasTerm)return;let cancelled=false;loadCatalog().then(rows=>{if(!cancelled)setCatalog(rows)},()=>{});return()=>{cancelled=true}},[hasTerm,term]);
 const localResults=useMemo(()=>{const q=query.trim();if(!q)return pages;return catalog.filter(r=>matchesSearch(r.name,q)||matchesSearch(r.meta,q)||matchesSearch(pageLabel(r),q)).sort((a,b)=>{
  const startA=matchesSearch(a.name.slice(0,q.length),q)?0:1;const startB=matchesSearch(b.name.slice(0,q.length),q)?0:1;return startA-startB||a.name.localeCompare(b.name);
 }).slice(0,40)},[query,t,catalog]);
 const archiveResults:Result[]=archive.query===term&&archive.status==='available'?archive.results.map(r=>{
  const id=Number(r.id)||0,params=new URLSearchParams(),label=r.kind==='npc'?'NPC':r.kind==='quest'?t('Quest','Görev','Quest'):r.kind==='spell'?t('Spell','Büyü','Zauber'):r.kind==='item'?t('Item','Eşya','Gegenstand'):r.kind==='raid'?t('Raid','Baskın','Schlachtzug'):t('Dungeon','Zindan','Dungeon');
  let page:SearchDestination['page']='dungeons',href='';
  if(r.kind==='spell'){page='spell-catalogue';href='/spells/'+id}
  else if(r.kind==='quest'&&r.context){page='atlas';params.set('mode','quests');params.set('zone',r.context);params.set('id','quest-id:'+id);href='/atlas?'+params}
  else if(r.kind==='item'){page='item-catalogue';href='/items/'+id}
  else if(r.kind==='quest'){page='quest-catalogue';href='/quests/'+id}
  else if(r.kind==='npc'){page='atlas';href='/atlas?'+new URLSearchParams({mode:'npcs',scope:'all',q:r.name})}
  else{href=dungeonPath(r.name)}
  const status=r.coverage==='not_implemented'?t('Not implemented','Uygulanmamış','Nicht implementiert'):r.coverage==='guide'?t('Guide','Rehber','Guide'):r.detailed?t('Saved details','Kayıtlı detay','Gespeicherte Details'):t('Catalog record','Katalog kaydı','Katalogeintrag');
  return {kind:r.kind,id,name:r.name,query:r.name,page,href,archive:true,archiveKey:r.kind+':'+r.id,detailed:r.detailed,coverage:r.coverage,meta:[label,r.context,id?'#'+id:'',status].filter(Boolean).join(' · ')};
 }):[];
 const results=[...archiveResults,...(npcMode?[]:localResults)].slice(0,40);
 useEffect(()=>{setActive(i=>Math.min(i,Math.max(0,results.length-1)))},[results.length,archive.query]);
 const select=(r:Result)=>{onClose();setQuery('');if(r.kind==='npc'&&r.href){void openNpc(r.id,r.name,r.href);return}if(r.href){goTo(r.href);window.scrollTo(0,0);return}saveSearchDestination(r);navigate(r.page);window.dispatchEvent(new CustomEvent(SEARCH_EVENT,{detail:r}));};
 if(!open)return null;
 return <div className="ep-global-search-shade" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
  <section ref={dialog} className="ep-global-search" role="dialog" aria-modal="true" aria-label={t("Search all of Everpath","Everpath genelinde ara","Ganz Everpath durchsuchen")}>
   <div className="ep-global-search__input"><Search size={22}/><input ref={input} maxLength={80} value={query} onChange={e=>{setQuery(e.target.value);setActive(0)}} onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setActive(i=>Math.max(0,Math.min(results.length-1,i+1)))}if(e.key==='ArrowUp'){e.preventDefault();setActive(i=>Math.max(0,i-1))}if(e.key==='Enter'&&results[active]){e.preventDefault();select(results[active])}}} placeholder={npcMode?t("Search NPC names…","NPC adı ara…","NPC-Namen suchen…"):t("Search quests, spells, items, dungeons…","Görev, büyü, eşya, zindan ara…","Quests, Zauber, Gegenstände, Dungeons suchen…")} aria-label={t("Search all Everpath content","Tüm Everpath içeriğinde ara","Alle Everpath-Inhalte durchsuchen")}/><button onClick={onClose} aria-label={t("Close site search","Aramayı kapat","Suche schließen")}><X size={20}/></button></div>
   <div className="ep-global-search__categories" role="group" aria-label={t("Search category","Arama kategorisi","Suchkategorie")}><button aria-pressed={!npcMode} onClick={()=>{if(!npcMode)return;setNpcMode(false);setArchive({query:"",results:[],status:"idle"});setActive(0)}}>{t("All","Tümü","Alle")}</button><button aria-pressed={npcMode} onClick={()=>{if(npcMode)return;setNpcMode(true);setArchive({query:"",results:[],status:"idle"});setActive(0)}}>NPC</button></div>
   <p className="ep-global-search__caption">{query.trim()?t(`${results.length} matching results (up to 40)`,`${results.length} eşleşen sonuç (en fazla 40)`,`${results.length} Treffer (bis zu 40)`):t("Explore Everpath pages","Everpath sayfalarını keşfet","Everpath-Seiten entdecken")} · {t('↑ ↓ Navigate · Enter Open · Esc Close','↑ ↓ Gezin · Enter Aç · Esc Kapat','↑ ↓ Navigieren · Enter Öffnen · Esc Schließen')}</p>
   {archiveStatus==='loading'&&<p className="ep-global-search__caption" role="status">{t('Searching saved game data…','Kayıtlı oyun verileri aranıyor…','Gespeicherte Spieldaten werden durchsucht…')}</p>}{archiveStatus==='unavailable'&&<p className="ep-global-search__caption" role="status">{t('Archive unavailable; local results remain.','Arşiv kullanılamıyor; yerel sonuçlar gösteriliyor.','Archiv nicht verfügbar; lokale Ergebnisse bleiben.')}</p>}
   <div className="ep-global-search__results" role="listbox" aria-label={t("Search results","Arama sonuçları","Suchergebnisse")}>{results.length?results.map((r,i)=><button type="button" role="option" aria-selected={active===i} key={r.archiveKey??`local:${r.kind}:${r.id}`} className={active===i?'is-active':''} onMouseEnter={()=>setActive(i)} onClick={()=>select(r)}><span className="ep-global-search__icon"><ResultIcon kind={r.kind}/></span><span className="ep-global-search__result-text"><strong>{pageLabel(r)}</strong><small>{r.meta}</small></span><ArrowRight size={15}/></button>):<div className="ep-global-search__empty">{t("Nothing found. Try an item name, profession or collection category.","Sonuç bulunamadı. Bir eşya adı, meslek veya koleksiyon kategorisi dene.","Nichts gefunden. Versuche einen Gegenstandsnamen, Beruf oder eine Sammlungskategorie.")}</div>}</div>
   <div className="ep-global-search__foot">{t("Searches saved Supabase game records and local catalogs. Search text is sent to Everpath; no live ForeverDB request is made for search.","Supabase’de kayıtlı oyun verilerini ve yerel katalogları arar. Arama metni Everpath’e gönderilir; arama için canlı ForeverDB isteği yapılmaz.","Durchsucht gespeicherte Supabase-Spieldaten und lokale Kataloge. Suchtext wird an Everpath gesendet; keine Live-Anfrage an ForeverDB für die Suche.")}</div>
  </section>
 </div>
}
