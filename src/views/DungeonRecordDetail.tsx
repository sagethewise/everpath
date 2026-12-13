import {useEffect,useRef,useState} from 'react';
import {X,ArrowUpRight,MapPin} from 'lucide-react';
import {useTranslation} from '../lib/language';
import {DungeonItemTooltip,useDungeonItem} from './DungeonItemTooltip';
type RecordRef={kind:'item'|'quest';id:number;name:string};
type Contact={name:string;zone:string;coordinates:{x:number;y:number}|null;instance:string;source:string};
type QuestLink={id:number;name:string;relation:string;source:string};
type Quest={name:string;level:number|null;requiredLevel:number|null;side:string;source:string;knownInForever:boolean|null;starts:Contact[];ends:Contact[];chain:{previous:QuestLink[];next:QuestLink[]};sourceUrl:string};
export function DungeonRecordDetail({record,onClose}:{record:RecordRef;onClose:()=>void}){
 const t=useTranslation(),dialog=useRef<HTMLDialogElement>(null);
 const [quest,setQuest]=useState<Quest|null>(null),[questError,setError]=useState(false),[retry,setRetry]=useState(0);
 const {item,error:itemError}=useDungeonItem(record.kind==='item'?record.id:null,true,0,retry);const error=record.kind==='item'?itemError:questError;
 useEffect(()=>{const node=dialog.current;node?.showModal();return()=>{if(node?.open)node.close()}},[]);
 useEffect(()=>{if(record.kind!=='quest')return;const ctrl=new AbortController();setError(false);fetch('/__everpath/quest-detail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:record.id}),signal:ctrl.signal}).then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).then(d=>{if(!ctrl.signal.aborted)setQuest(d.quest)}).catch(()=>{if(!ctrl.signal.aborted)setError(true)});return()=>ctrl.abort()},[record.id,record.kind,retry]);
 const contacts=(rows:Contact[])=>(rows??[]).map((c,i)=><div className="dj-coverage-row" key={i}><div><strong>{c.name}</strong><small>{[c.zone,c.instance,c.source].filter(Boolean).join(' · ')}</small></div>{c.coordinates&&<span><MapPin size={14}/> {c.coordinates.x}, {c.coordinates.y}</span>}</div>);
 const links=(rows:QuestLink[])=>(rows??[]).map((q,i)=><div className="dj-coverage-row" key={i}><a href={'https://foreverdb.net/quest/'+q.id} target="_blank" rel="noreferrer">{q.name}</a><small>{q.relation} · {q.source}</small></div>);
 return <dialog ref={dialog} className="dj-record-dialog" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
 <div className="dj-record-body"><header><div><span className="dj-eyebrow">{record.kind==='item'?t('Item details','Eşya detayları','Gegenstandsdetails'):t('Quest details','Görev detayları','Questdetails')}</span><h2>{item?.name??quest?.name??record.name}</h2></div><button type="button" onClick={onClose} aria-label={t('Close','Kapat','Schließen')}><X size={22}/></button></header>
 {error?<div className="dj-notice" role="status">{t('Details could not be loaded.','Detaylar alınamadı.','Details konnten nicht geladen werden.')} <button onClick={()=>setRetry(v=>v+1)}>{t('Retry','Tekrar dene','Erneut versuchen')}</button></div>:!item&&!quest?<p role="status" className="dj-empty">{t('Loading details…','Detaylar yükleniyor…','Details werden geladen…')}</p>:null}
 {item&&<DungeonItemTooltip item={item}/>}
 {quest&&<><div className="dj-record-meta">{[quest.side,quest.requiredLevel!==null?t('Requires level ','Gereken seviye ','Benötigte Stufe ')+quest.requiredLevel:'',quest.knownInForever===true?t('Known in Forever','Forever’da biliniyor','In Forever bekannt'):''].filter(Boolean).join(' · ')}</div><h3>{t('Starts at','Başlangıç','Startet bei')}</h3>{quest.starts?.length?contacts(quest.starts):<p>—</p>}<h3>{t('Ends at','Teslim noktası','Endet bei')}</h3>{quest.ends?.length?contacts(quest.ends):<p>—</p>}<h3>{t('Previous / related quests','Önceki / ilişkili görevler','Vorherige / verwandte Quests')}</h3>{links(quest.chain?.previous??[])}<h3>{t('Next quests','Sonraki görevler','Nächste Quests')}</h3>{links(quest.chain?.next??[])}</>}
 <p className="dj-credit">ForeverDB · {item?.source??quest?.source??''}</p><a className="dj-atlas-link" href={item?.sourceUrl??quest?.sourceUrl??'https://foreverdb.net/'+record.kind+'/'+record.id} target="_blank" rel="noopener noreferrer">{t('Open source','Kaynağı aç','Quelle öffnen')} <ArrowUpRight size={14}/></a>
 </div></dialog>
}
