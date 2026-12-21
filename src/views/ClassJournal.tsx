import {useEffect,useMemo,useState} from 'react';
import {ArrowLeft,ArrowRight,BookOpen,Cat,Crosshair,Flame,GraduationCap,Leaf,ScrollText,Shield,Skull,Sparkles,Swords,Zap} from 'lucide-react';
import {useTranslation} from '../lib/language';
import {useAtlasLookup} from '../lib/use-atlas-lookup';
import {readClassSpellDetails,type SpellRow} from '../lib/catalogue';
import './SpellCatalogue.css';
import './ClassJournal.css';

const classes=[
 ['druid','Druid','Druid','Druide','#ff9b48',Leaf],
 ['hunter','Hunter','Avcı','Jäger','#abd473',Crosshair],
 ['mage','Mage','Büyücü','Magier','#69ccf0',Sparkles],
 ['paladin','Paladin','Paladin','Paladin','#f58cba',Shield],
 ['priest','Priest','Rahip','Priester','#efefef',Flame],
 ['rogue','Rogue','Rogue','Schurke','#fff06a',Cat],
 ['shaman','Shaman','Şaman','Schamane','#65a6ff',Zap],
 ['warlock','Warlock','Warlock','Hexenmeister','#9482c9',Skull],
 ['warrior','Warrior','Savaşçı','Krieger','#c79c6e',Swords],
] as const;
type ClassEntry=typeof classes[number];
type ClassRow={id:number;kind:string;name?:string|null;learned:string|null;level:number|null};
type Trainer={id:number;spells:number[];contacts:{name:string;zone:string;x:number|null;y:number|null;side:string|null}[]};
type Journal={source:string;class:string;rows:ClassRow[];trainers:Trainer[];quests:{id:number;name:string;level:number|null;faction:string|null}[]};
type Tab='ability'|'talent'|'quest'|'trainer';
const levelOrder=(n:number|null|undefined)=>typeof n==='number'&&n>0?n:99;
const iconUrl=(url:string|null|undefined)=>url&&/^https:\/\/(?:foreverdb\.net\/icons\/\d+\.webp|sabqnocmojsvqchufplj\.supabase\.co\/storage\/v1\/object\/public\/everpath-media\/icons\/foreverdb\/\d+\.webp)$/.test(url)?url:null;

function ClassContent({entry}:{entry:ClassEntry}){
 const [slug,en,tr,de,color,Icon]=entry,t=useTranslation();
 const journal=useAtlasLookup<Journal>('class-journal',{class:slug});
 const archive=journal.data?.source==='supabase-archive'&&journal.data.class===slug?journal.data:null;
 const [spells,setSpells]=useState<SpellRow[]>([]),[spellState,setSpellState]=useState<'loading'|'ready'|'error'>('loading'),[retry,setRetry]=useState(0);
 const [tab,setTab]=useState<Tab>('ability'),[query,setQuery]=useState(''),[limit,setLimit]=useState(60);
 useEffect(()=>{const ac=new AbortController();setSpellState('loading');readClassSpellDetails(slug,ac.signal).then(rows=>{if(!ac.signal.aborted){setSpells(rows);setSpellState('ready')}}).catch(()=>{if(!ac.signal.aborted)setSpellState('error')});return()=>ac.abort()},[slug,retry]);
 const rows=useMemo(()=>{
  const byId=new Map(spells.map(s=>[s.spell_id,s]));
  const merged=new Map<string,{id:number;kind:string;name:string;level:number|null;rank:string|null;learned:string|null;icon:string|null;matched:boolean}>();
  for(const r of archive?.rows??[]){
   const details=byId.get(r.id),name=details?.name??r.name;
   if(!name||!['ability','talent'].includes(r.kind))continue;
   merged.set(r.kind+':'+r.id,{id:r.id,kind:r.kind,name,level:r.level??details?.class_required_level??details?.spell_required_level??null,rank:details?.rank??null,learned:r.learned,icon:iconUrl(details?.icon),matched:details?.detail_status==='matched'});
  }
  for(const s of spells)for(const kind of s.relation_kinds??[]){
   const key=kind+':'+s.spell_id;
   if(!s.name||!['ability','talent'].includes(kind)||merged.has(key))continue;
   merged.set(key,{id:s.spell_id,kind,name:s.name,level:s.class_required_level??s.spell_required_level,rank:s.rank,learned:null,icon:iconUrl(s.icon),matched:s.detail_status==='matched'});
  }
  return [...merged.values()].sort((a,b)=>levelOrder(a.level)-levelOrder(b.level)||a.name.localeCompare(b.name)||a.id-b.id);
 },[archive,spells]);
 const search=query.trim().toLowerCase(),filtered=rows.filter(r=>r.kind===tab&&r.name.toLowerCase().includes(search));
 const quests=(archive?.quests??[]).filter(q=>q.name?.toLowerCase().includes(search)).sort((a,b)=>levelOrder(a.level)-levelOrder(b.level)||a.name.localeCompare(b.name));
 const trainers=(archive?.trainers??[]).flatMap(v=>(v.contacts??[]).map((c,i)=>({...c,id:v.id,key:v.id+':'+i,spells:v.spells?.length??0}))).filter(c=>[c.name,c.zone,c.side].join(' ').toLowerCase().includes(search)).sort((a,b)=>a.zone.localeCompare(b.zone)||a.name.localeCompare(b.name));
 const tabs:[Tab,string][]=[['ability',t('Abilities','Yetenekler','Fähigkeiten')],['talent',t('Talents','Talentlar','Talente')],['quest',t('Class quests','Sınıf görevleri','Klassenquests')],['trainer',t('Trainers','Eğitmenler','Lehrer')]];
 const loading=tab==='ability'||tab==='talent'?spellState==='loading'||journal.loading:journal.loading;
 const error=tab==='ability'||tab==='talent'?spellState==='error'&&!rows.length||!!journal.error&&!rows.length:!!journal.error;
 const count=tab==='quest'?quests.length:tab==='trainer'?trainers.length:filtered.length;
 return <>
 <a className="cj-read-back" href="#/class-journal"><ArrowLeft size={16}/>{t('All classes','Tüm sınıflar','Alle Klassen')}</a>
 <header className="cj-read-header"><Icon size={34} style={{color}}/><div><h1 style={{color}}>{t(en,tr,de)}</h1><p>{t('Class abilities, learning sources and quests in Forever.','Forever sınıf yetenekleri, öğrenme kaynakları ve görevleri.','Klassenfähigkeiten, Lernquellen und Quests in Forever.')}</p></div></header>
 <div className="quest-chain-directions cj-read-tabs" role="group" aria-label={t('Class journal sections','Sınıf günlüğü bölümleri','Klassenjournal-Bereiche')}>{tabs.map(([id,label])=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setQuery('');setLimit(60)}}>{label}</button>)}</div>
 <section className="panel ep-cat-panel"><label className="ep-cat-field"><span>{t('Search records','Kayıtlarda ara','Einträge suchen')}</span><input value={query} onChange={e=>{setQuery(e.target.value);setLimit(60)}} placeholder={t('Search…','Ara…','Suchen…')}/></label>
 {loading&&<p role="status">{t('Loading saved records…','Kayıtlar yükleniyor…','Gespeicherte Einträge werden geladen…')}</p>}
 {error&&<p role="alert">{t('Class archive unavailable.','Sınıf arşivi alınamadı.','Klassenarchiv nicht verfügbar.')} <button type="button" className="ep-cat-button" onClick={()=>{journal.retry();setRetry(n=>n+1)}}>{t('Retry','Tekrar dene','Erneut versuchen')}</button></p>}
 {!loading&&!error&&!count&&<p>{t('No matching saved records.','Eşleşen kayıt bulunamadı.','Keine passenden Einträge.')}</p>}
 <div className="ep-cat-list">
 {(tab==='ability'||tab==='talent')&&filtered.slice(0,limit).map(r=><article className="ep-cat-row" key={r.kind+':'+r.id}><span className="ep-cat-icon">{r.icon?<img src={r.icon} alt="" width={36} height={36} loading="lazy" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/>:<BookOpen size={20}/>}</span><div className="ep-cat-row-info"><strong>{r.name}</strong><small>{[r.rank,r.learned].filter(Boolean).join(' · ')}</small></div><span className="ep-cat-level">{r.level!=null?t('Level','Seviye','Stufe')+' '+r.level:'—'}</span>{r.matched&&<a className="ep-cat-link" href={'#/spells/'+r.id+'?from=class-journal&class='+slug} aria-label={r.name}><ArrowRight size={17}/></a>}</article>)}
 {tab==='quest'&&quests.slice(0,limit).map(q=><a className="ep-cat-row" key={q.id} href={'#/quests/'+q.id}><span className="ep-cat-icon"><ScrollText size={20}/></span><div className="ep-cat-row-info"><strong>{q.name}</strong><small>{q.faction??''}</small></div><span className="ep-cat-level">{q.level!=null?t('Level','Seviye','Stufe')+' '+q.level:'—'}</span><ArrowRight size={17}/></a>)}
 {tab==='trainer'&&trainers.slice(0,limit).map(c=><a className="ep-cat-row" key={c.key} href={'#/atlas?'+new URLSearchParams({mode:'npcs',zone:c.zone,q:c.name})}><span className="ep-cat-icon"><GraduationCap size={20}/></span><div className="ep-cat-row-info"><strong>{c.name}</strong><small>{[c.zone,c.side,c.x!=null&&c.y!=null?c.x.toFixed(1)+', '+c.y.toFixed(1):null].filter(Boolean).join(' · ')}</small></div><ArrowRight size={17}/></a>)}
 </div>{count>limit&&<button className="ep-cat-button" type="button" onClick={()=>setLimit(n=>n+60)}>{t('Load more','Daha fazla yükle','Mehr laden')}</button>}
 </section></>;
}
export default function ClassJournal({initialClass=''}:{initialClass?:string}){
 const t=useTranslation(),entry=classes.find(c=>c[0]===initialClass);
 return <main className="page-body page-body--wide ep-catalogue cj-read">
 {entry?<ClassContent key={entry[0]} entry={entry}/>:<><header className="page-hero"><div><h1>{t('Class Journal','Sınıf Günlüğü','Klassenjournal')}</h1><p>{t('Discover each class in World of Warcraft: Forever.','World of Warcraft: Forever sınıflarını keşfet.','Entdecke die Klassen in World of Warcraft: Forever.')}</p></div><BookOpen size={40}/></header>
 <div className="cj-read-grid">{classes.map(([slug,en,tr,de,color,Icon])=><a key={slug} href={'#/class-journal?class='+slug} className="cj-read-card"><Icon size={30} style={{color}}/><strong>{t(en,tr,de)}</strong><ArrowRight size={17}/></a>)}</div></>}
 </main>;
}
