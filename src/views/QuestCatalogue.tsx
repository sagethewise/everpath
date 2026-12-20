import QuestEligibilityPanel from '../components/QuestEligibilityPanel';
import QuestGraphPanel from '../components/QuestGraphPanel';
import ArchiveRelationshipPanel from '../components/ArchiveRelationshipPanel';
import {QuestReputation,ReputationCatalogue} from '../components/QuestReputation';
import {useEffect,useState} from 'react';
import {BookOpen,ArrowRight,Search} from 'lucide-react';
import {readCatalogue} from '../lib/catalogue';
import {useTranslation} from '../lib/language';
import './SpellCatalogue.css';
type Row={id:number;name:string;zone:string|null;side:string|null;level:number|null;requiredLevel:number|null;status:string};
type Link={id:number;name:string|null;relation:string;source:string};
type Detail=Row&{chain:{previous:Link[];next:Link[]}};
const relations:Record<string,[string,string,string]>={
 'Complete first':['Complete first','Önce tamamla','Zuerst abschließen'],
 'One of these first':['One of these first','Önce bunlardan biri','Zuerst eine davon'],
 'Must be active':['Must be active','Aktif olmalı','Muss aktiv sein'],
 'Next quest':['Next quest','Sonraki görev','Nächste Quest'],
 'Offered after':['Offered after','Sonrasında sunulur','Danach verfügbar'],
 'Quest line':['Quest line','Görev dizisi','Questreihe'],
 'Chain link':['Chain link','Zincir bağlantısı','Kettenverknüpfung']
};
export function QuestCatalogue(){
 const t=useTranslation(),[input,setInput]=useState(''),[search,setSearch]=useState(''),[after,setAfter]=useState(0),[next,setNext]=useState<number|null>(null),[rows,setRows]=useState<Row[]>([]),[status,setStatus]=useState('loading'),[retry,setRetry]=useState(0);
 useEffect(()=>{const ac=new AbortController();setStatus('loading');readCatalogue<Row>('quest-catalogue',{after,limit:50,search:search||null},ac.signal).then(p=>{if(ac.signal.aborted)return;setRows(old=>after===0?p.rows:[...old,...p.rows.filter(r=>!old.some(o=>o.id===r.id))]);setNext(p.nextAfter);setStatus('ready')}).catch(()=>{if(!ac.signal.aborted)setStatus('error')});return()=>ac.abort()},[after,search,retry]);
 return <main className="page-body page-body--wide ep-catalogue"><section className="page-hero"><div><h1>{t('Quest Catalogue','Görev Kataloğu','Questkatalog')}</h1><p>{t('Find saved quests and their chain links.','Kayıtlı görevleri ve zincir bağlantılarını bul.','Gespeicherte Quests und ihre Verknüpfungen finden.')}</p></div><BookOpen size={48}/></section><ReputationCatalogue/><section className="panel ep-cat-panel"><form className="ep-cat-controls" onSubmit={e=>{e.preventDefault();setRows([]);setAfter(0);setNext(null);setSearch(input.trim());setRetry(x=>x+1)}}><label className="ep-cat-field"><span>{t('Name, zone or ID','Ad, bölge veya ID','Name, Gebiet oder ID')}</span><input value={input} maxLength={100} onChange={e=>setInput(e.target.value)}/></label><button className="ep-cat-button"><Search size={16}/>{t('Search','Ara','Suchen')}</button></form>
 {status==='loading'&&<p role="status">{t('Reading archive…','Arşiv okunuyor…','Archiv wird geladen…')}</p>}{status==='error'&&<p role="alert">{t('Catalogue unavailable.','Kataloğa erişilemiyor.','Katalog nicht verfügbar.')} <button onClick={()=>setRetry(x=>x+1)}>{t('Retry','Tekrar dene','Erneut versuchen')}</button></p>}{status==='ready'&&!rows.length&&<p>{t('No matching quests.','Eşleşen görev yok.','Keine passenden Quests.')}</p>}
 <div className="ep-cat-list">{rows.map(q=><article className="ep-cat-row" key={q.id}><div className="ep-cat-row-info"><strong>{q.name}</strong><small>{['#'+q.id,q.zone,q.side,q.level!=null?t('Level','Seviye','Stufe')+' '+q.level:null].filter(Boolean).join(' · ')}</small></div><a className="ep-cat-link" href={'#/quests/'+q.id} aria-label={q.name}><ArrowRight size={18}/></a></article>)}</div>{status==='ready'&&next!==null&&<button className="ep-cat-button" onClick={()=>setAfter(next)}>{t('Load more','Daha fazla yükle','Mehr laden')}</button>}<small className="ep-cat-credit">Data from ForeverDB.net · Supabase archive</small></section></main>
}
export function QuestDetail({id}:{id:number}){
 const t=useTranslation(),[quest,setQuest]=useState<Detail|null|undefined>(undefined),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{const ac=new AbortController();setQuest(undefined);setError(false);fetch('/__everpath/quest-catalogue-detail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id}),signal:ac.signal}).then(async r=>{if(!r.ok)throw Error();return r.json()}).then(r=>{if(ac.signal.aborted)return;if(r.source!=='supabase-archive'||r.quest!==null&&r.quest?.id!==id)throw Error();setQuest(r.quest)}).catch(()=>{if(!ac.signal.aborted)setError(true)});return()=>ac.abort()},[id,retry]);
 return <main className="page-body page-body--wide ep-catalogue"><div className="bread"><a href="#/quest-catalogue">{t('Quest Catalogue','Görev Kataloğu','Questkatalog')}</a> › #{id}</div>{error?<p role="alert">{t('Archive unavailable.','Arşive erişilemiyor.','Archiv nicht verfügbar.')} <button onClick={()=>setRetry(x=>x+1)}>{t('Retry','Tekrar dene','Erneut versuchen')}</button></p>:quest===undefined?<p role="status">{t('Reading archive…','Arşiv okunuyor…','Archiv wird geladen…')}</p>:quest===null?<p>{t('No verified catalogue entry.','Doğrulanmış katalog kaydı yok.','Kein bestätigter Katalogeintrag.')}</p>:<><section className="page-hero"><div><h1>{quest.name}</h1><p>{['#'+id,quest.zone,quest.side,quest.requiredLevel!=null?t('Required level','Gerekli seviye','Benötigte Stufe')+' '+quest.requiredLevel:null].filter(Boolean).join(' · ')}</p></div><BookOpen size={48}/></section><QuestEligibilityPanel key={"eligibility-"+id} id={id}/><QuestGraphPanel key={id} id={id}/><QuestReputation id={id}/><ArchiveRelationshipPanel key={id} id={id} kind="quest"/>{(['previous','next'] as const).map(dir=><section key={dir} className="panel ep-cat-panel"><h2>{dir==='previous'?t('Previous quests','Önceki görevler','Vorherige Quests'):t('Next quests','Sonraki görevler','Nächste Quests')}</h2>{quest.chain[dir].length===0&&<p>{t('No saved links.','Kayıtlı bağlantı yok.','Keine gespeicherten Verknüpfungen.')}</p>}{quest.chain[dir].map(q=><article className="ep-cat-row" key={q.id+'-'+q.relation}><div className="ep-cat-row-info"><strong>{q.name||'#'+q.id}</strong><small>#{q.id} · {relations[q.relation]?t(...relations[q.relation]):q.relation}</small></div><a href={'#/quests/'+q.id} className="ep-cat-link" aria-label={q.name||String(q.id)}><ArrowRight size={18}/></a></article>)}</section>)}<small className="ep-cat-credit">Data from ForeverDB.net · Supabase archive</small></>}</main>
}
