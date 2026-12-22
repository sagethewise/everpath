import {RecordCard,RecordCards} from '../components/RecordCard';
import {useEffect,useState} from 'react';
import {BookOpen,Search} from 'lucide-react';
import {useTranslation} from '../lib/language';
import {readCatalogue,type SpellRow} from '../lib/catalogue';
import './SpellCatalogue.css';
const classes=['druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior'];
const classLabels:Record<string,[string,string,string]>={druid:['Druid','Druid','Druide'],hunter:['Hunter','Avcı','Jäger'],mage:['Mage','Büyücü','Magier'],paladin:['Paladin','Paladin','Paladin'],priest:['Priest','Rahip','Priester'],rogue:['Rogue','Rogue','Schurke'],shaman:['Shaman','Şaman','Schamane'],warlock:['Warlock','Warlock','Hexenmeister'],warrior:['Warrior','Savaşçı','Krieger']};
const safeIcon=(url:string|null)=>typeof url==='string'&&/^https:\/\/foreverdb\.net\/icons\/\d+\.webp$/.test(url)?url:null;
function SpellIcon({url}:{url:string|null}){const [failed,setFailed]=useState(false);const icon=safeIcon(url);return icon&&!failed?<img src={icon} alt="" width={44} height={44} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<BookOpen size={22}/>}
export function SpellCatalogue({initialClass=''}:{initialClass?:string}){
 const t=useTranslation(),[className,setClass]=useState(classes.includes(initialClass)?initialClass:''),[input,setInput]=useState(''),[search,setSearch]=useState(''),[rows,setRows]=useState<SpellRow[]>([]),[after,setAfter]=useState(0),[hasMore,setHasMore]=useState(false),[status,setStatus]=useState<'loading'|'ready'|'error'>('loading'),[retry,setRetry]=useState(0);
 const reset=()=>{setRows([]);setAfter(0);setHasMore(false);setStatus('loading')};
 useEffect(()=>{const ac=new AbortController();setStatus('loading');
  void readCatalogue<SpellRow>('spell-catalogue',{after,limit:50,class:className||null,search:search||null},ac.signal).then(page=>{if(ac.signal.aborted)return;setRows(old=>after===0?page.rows:[...old,...page.rows.filter(r=>!old.some(o=>o.spell_id===r.spell_id))]);setStatus('ready');setHasMore(page.rows.length===50&&page.nextAfter!==null&&page.nextAfter>after)}).catch(()=>{if(!ac.signal.aborted)setStatus('error')});
  return()=>ac.abort()
 },[after,className,search,retry]);
 const last=rows.at(-1)?.spell_id??0;
 return <main className="page-body page-body--wide ep-catalogue"><div className="bread">{t('Home › Spell Catalogue','Ana sayfa › Yetenek Kataloğu','Startseite › Zauberkatalog')}</div><section className="page-hero"><div><h1>{t('Spell Catalogue','Yetenek Kataloğu','Zauberkatalog')}</h1><p>{t('Search saved spell records or filter by class. Missing details will be added as the archive grows.','Kayıtlı yetenekleri ara veya sınıfa göre filtrele. Eksik detaylar arşiv büyüdükçe eklenecek.','Durchsuche gespeicherte Zauber oder filtere nach Klasse. Fehlende Details werden ergänzt.')}</p></div><BookOpen size={48} aria-hidden="true"/></section>
 <section className="ep-record-browser"><form className="ep-cat-controls" onSubmit={e=>{e.preventDefault();reset();setSearch(input.trim());setRetry(v=>v+1)}}><label className="ep-cat-field"><span>{t('Search by name','Ada göre ara','Nach Namen suchen')}</span><input value={input} maxLength={100} onChange={e=>setInput(e.target.value)} placeholder={t('Spell name','Yetenek adı','Zaubername')}/></label><label className="ep-cat-field"><span>{t('Class','Sınıf','Klasse')}</span><select value={className} onChange={e=>{reset();setClass(e.target.value)}}><option value="">{t('All spells','Tüm yetenekler','Alle Zauber')}</option>{classes.map(c=><option key={c} value={c}>{t(...classLabels[c])}</option>)}</select></label><button type="submit" className="ep-cat-button"><Search size={16}/>{t('Search','Ara','Suchen')}</button></form>
 {status==='loading'&&<p role="status">{t('Loading saved records…','Kayıtlar yükleniyor…','Gespeicherte Einträge werden geladen…')}</p>}
 {status==='error'&&<p role="alert">{t('Saved catalogue unavailable.','Kayıtlı kataloğa erişilemiyor.','Gespeicherter Katalog nicht verfügbar.')} <button type="button" className="ep-cat-button" onClick={()=>setRetry(v=>v+1)}>{t('Retry','Tekrar dene','Erneut versuchen')}</button></p>}
 {status==='ready'&&!rows.length&&<p>{t('No matching spells.','Eşleşen yetenek yok.','Keine passenden Zauber.')}</p>}
 {rows.length>0&&<RecordCards>{rows.filter(row=>row.name||row.detail_status==='matched').map(row=>{const level=row.class_required_level??row.spell_required_level,ready=row.detail_status==='matched';return <RecordCard key={row.spell_id} href={ready?'/spells/'+row.spell_id+'?from=catalogue'+(className?'&class='+className:''):undefined} icon={<SpellIcon url={row.icon}/>} name={row.name||'#'+row.spell_id} meta={['#'+row.spell_id,row.rank,row.school]} level={level!=null?t('Level','Seviye','Stufe')+' '+level:null} pending={ready?undefined:t('Details pending','Detay bekliyor','Details ausstehend')}/>})}</RecordCards>}
 {status==='ready'&&hasMore&&rows.length>0&&<button className="ep-cat-button" disabled={last===after} onClick={()=>setAfter(last)}>{t('Load more','Daha fazla yükle','Mehr laden')}</button>}
 </section></main>
}
