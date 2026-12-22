import {classPath} from '../lib/class-path.mjs';
import {serverRecord} from '../lib/server-record';
import {useRecordTitle} from '../lib/page-meta-client';
import {routeParams} from '../lib/route';
import {ForeverDbRecipe} from '../components/ForeverDbRecipe';
import {useEffect,useState} from 'react';
import {ArrowLeft,BookOpen} from 'lucide-react';
import {useTranslation} from '../lib/language';
import './ClassWorkshop.css';
import './SpellDetail.css';
type RecordData=Record<string,unknown>;
const object=(v:unknown):RecordData|null=>v!==null&&typeof v==='object'&&!Array.isArray(v)?v as RecordData:null;
const scalar=(v:unknown):string|null=>typeof v==='string'&&v.trim()?v:typeof v==='number'&&Number.isFinite(v)?String(v):typeof v==='boolean'?String(v):null;
function getSpell(raw:unknown,id:number):RecordData|null{
 const root=object(raw);if(!root)return null;
 const candidates=[object(root.spell),root,...(Array.isArray(root.spells)?root.spells.map(object):[])];
 return candidates.find(v=>v&&Number(v.spellId??v.id??v.spellID)===id&&typeof v.name==='string')??null;
}
function safeIcon(v:unknown){if(typeof v!=='string')return null;try{const u=new URL(v);return u.protocol==='https:'&&/(^|\.)(foreverdb\.net|blizzard\.com|battle\.net|zamimg\.com)$/.test(u.hostname)?u.href:null}catch{return null}}
function safeCdn(v:unknown){return typeof v==='string'&&/^https:\/\/sabqnocmojsvqchufplj\.supabase\.co\/storage\/v1\/object\/public\/everpath-media\/icons\/foreverdb\/\d+\.webp$/.test(v)?v:null}
const seconds=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v/1000+' s':null;
const yards=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v+' yd':null;
function valueText(v:unknown):string|null{const simple=scalar(v);if(simple!==null)return simple;if(Array.isArray(v)){const parts=v.map(valueText).filter(Boolean);return parts.length?parts.join(' · '):null}const o=object(v);if(!o)return null;return Object.entries(o).map(([k,val])=>{const s=scalar(val);return s===null?null:k+': '+s}).filter(Boolean).join(' · ')||null}
export function SpellDetail({id}:{id:number}){
 const t=useTranslation(),[spell,setSpell]=useState<RecordData|null>(null),[build,setBuild]=useState<string|null>(null),[status,setStatus]=useState('loading'),[retry,setRetry]=useState(0),[failedIcon,setFailedIcon]=useState<string|null>(null),[failedSource,setFailedSource]=useState(false),[cdn,setCdn]=useState<string|null>(null),[savedAt,setSavedAt]=useState<string|null>(null),[stale,setStale]=useState(false);
 useEffect(()=>{const ac=new AbortController();setStatus('loading');setSpell(null);setBuild(null);setFailedIcon(null);setFailedSource(false);setCdn(null);setSavedAt(null);setStale(false);window.scrollTo(0,0);
  if(!Number.isSafeInteger(id)||id<1||id>100000000){setStatus('missing');return()=>ac.abort()}
  void (async()=>{try{let raw=(retry?null:serverRecord('/spells/'+id)) as RecordData|null;if(!raw){const r=await fetch('/__everpath/workshop-class',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'spell',id}),signal:ac.signal});if(!r.ok)throw Error(String(r.status));raw=await r.json() as RecordData}if(ac.signal.aborted)return;const record=getSpell(raw.data,id);if(!record){setStatus('missing');return}setSpell(record);setCdn(safeCdn(raw.cdnIcon));setSavedAt(raw.dataSource==='supabase-snapshot'?scalar(raw.savedAt):null);setBuild(scalar(raw.build));setStale(raw.archiveStale===true);setStatus('ready')}catch{if(!ac.signal.aborted)setStatus('error')}})();return()=>ac.abort()
 },[id,retry]);
 useRecordTitle(scalar(spell?.name),'spells');
 const params=routeParams();
 const requestedClass=params.get('class')??'';
 const recipeProfession=params.get('profession'),recipeName=params.get('recipe');
 const recipeRequested=recipeProfession!==null&&['alchemy','blacksmithing','cooking','enchanting','engineering','first-aid','fishing','herbalism','leatherworking','mining','skinning','tailoring','lockpicking'].includes(recipeProfession)&&recipeName!==null&&recipeName.trim().length>0&&recipeName.length<=180;
 const backClass=['druid','warrior','paladin','hunter','rogue','priest','shaman','mage','warlock'].includes(requestedClass)?requestedClass:'';
 const journalBack=params.get('from')==='class-journal';
 const catalogueBack=params.get('from')==='catalogue'||import.meta.env.VITE_ENABLE_CLASS_WORKSHOP!=='true';
 const backHref=journalBack?(backClass?classPath(backClass):'/class-journal'):catalogueBack?'/spell-catalogue'+(backClass?'?class='+backClass:''):backClass==='druid'?'/workshop/druid':backClass?'/workshop?class='+backClass:'/workshop';
 const sourceIcon=safeIcon(spell?.iconUrl??spell?.icon),icon=cdn&&failedIcon!==cdn?cdn:sourceIcon&&!failedSource&&failedIcon!==sourceIcon&&(!cdn||sourceIcon!==cdn)?sourceIcon:null,description=scalar(spell?.description??spell?.tooltip);
 const facts=spell?[[t('Rank','Rank','Rang'),spell.rank],[t('Required level','Gerekli seviye','Benötigte Stufe'),spell.requiredLevel??spell.learnedLevel],[t('School','Büyü okulu','Magieschule'),spell.school],[t('Cast time','Cast süresi','Zauberzeit'),spell.castTime??seconds(spell.castTimeMs)],[t('Range','Menzil','Reichweite'),spell.range??yards(spell.rangeYards)],[t('Cooldown','Bekleme süresi','Abklingzeit'),spell.cooldown??seconds(spell.cooldownMs)],[t('Resource cost','Kaynak maliyeti','Ressourcenkosten'),spell.cost??spell.costs??spell.powerCost],[t('Passive','Pasif','Passiv'),spell.isPassive??spell.passive],[t('Class','Sınıf','Klasse'),spell.className??spell.class],[t('Prerequisite','Ön koşul','Voraussetzung'),spell.prerequisites??spell.prerequisite]].map(([label,v])=>({label:String(label),value:valueText(v)})).filter(x=>x.value!==null):[];
 const ranks=spell&&Array.isArray(spell.ranks)?spell.ranks.map(object).filter((v):v is RecordData=>v!==null):[];
 return <main className="cw-shell ep-spell-detail"><a className="cw-back" href={backHref}><ArrowLeft size={17}/>{journalBack?t('Back to Class Journal','Sınıf Günlüğüne dön','Zurück zum Klassenjournal'):catalogueBack?t('Back to Spell Catalogue','Yetenek Kataloğuna dön','Zurück zum Zauberkatalog'):t('Back to Class Workshop','Sınıf Atölyesine dön','Zur Klassenwerkstatt')}</a><header className="cw-hero"><div className="ep-spell-detail-icon">{icon?<img src={icon} alt="" width={80} height={80} referrerPolicy="no-referrer" onError={()=>{if(icon===cdn)setFailedIcon(icon);else setFailedSource(true)}}/>:<BookOpen size={40}/>}</div><div><small>EVERPATH / SPELL DETAILS</small><h1>{scalar(spell?.name)??t('Spell details','Yetenek detayları','Zauberdetails')}</h1><p>Spell ID: {id}{build?' · Build '+build:''}</p>{savedAt&&<small>{t('Saved data','Kayıtlı veri','Gespeicherte Daten')} · {new Date(savedAt).toLocaleDateString()}{stale?' · '+t('Older build','Önceki build','Älterer Build'):''}</small>}</div></header>
 {status==='loading'&&<p role="status">{t('Loading spell data…','Yetenek verisi yükleniyor…','Zauberdaten werden geladen…')}</p>}
 {status==='error'&&<section><p>{t('The spell source is temporarily unavailable.','Yetenek kaynağına şu anda erişilemiyor.','Die Zauberquelle ist vorübergehend nicht verfügbar.')}</p><button type="button" onClick={()=>setRetry(x=>x+1)}>{t('Retry','Tekrar dene','Erneut versuchen')}</button></section>}
 {status==='missing'&&<p>{t('No matching spell record could be confirmed for this ID.','Bu ID için eşleşen yetenek kaydı doğrulanamadı.','Für diese ID konnte kein passender Zauber bestätigt werden.')}</p>}
 {status==='ready'&&<><section className="ep-spell-description"><h2>{t('Description','Açıklama','Beschreibung')}</h2><p>{description??t('No description returned by the source.','Kaynak açıklama döndürmedi.','Keine Beschreibung von der Quelle.')}</p></section>{facts.length>0&&<section><h2>{t('Spell information','Yetenek bilgileri','Zauberinformationen')}</h2><dl className="ep-spell-facts">{facts.map(({label,value})=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>}{ranks.length>0&&<section><h2>{t('Ranks','Ranklar','Ränge')}</h2><div className="ep-spell-ranks">{ranks.map((rank,i)=>{const rankId=Number(rank.spellId??rank.id);const title=scalar(rank.name)??('Rank '+(scalar(rank.rank)??String(i+1)));return Number.isSafeInteger(rankId)&&rankId>0&&rankId<=100000000?<a key={i} href={'/spells/'+rankId+(backClass?'?class='+backClass+(journalBack?'&from=class-journal':''):'')}>{title}{rankId===id?' · '+t('Current','Mevcut','Aktuell'):''}</a>:<span key={i}>{title}</span>})}</div></section>}</>}
 {recipeRequested&&<ForeverDbRecipe key={id+":"+recipeProfession+":"+recipeName} recipe={{id,name:recipeName!}} archiveProfession={recipeProfession!} open/>}
 </main>
}
