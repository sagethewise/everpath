import {useEffect,useState} from 'react';
import {useTranslation} from '../lib/language';
type Scope='initial-entry'|'alternate-entrance'|'internal-progression'|'preparation'|'reward';
type Row={key:string;scope:Scope;requirement:'required'|'not-announced'|'unverified'|'optional'|'related';faction:'alliance'|'horde'|'both';classes:string[];note:[string,string,string];quest:{id:number;name:string;status:string}|null;item:{id:string;name:string}|null};
const scopes:Scope[]=['initial-entry','alternate-entrance','internal-progression','preparation','reward'];
const labels:Record<string,[string,string,string]>={'initial-entry':['İlk giriş','Initial entry','Erstzugang'],'alternate-entrance':['Alternatif giriş','Alternate entrance','Alternativer Zugang'],'internal-progression':['İç ilerleme','Internal progression','Interner Fortschritt'],preparation:['Hazırlık','Preparation','Vorbereitung'],reward:['Ödül görevleri','Reward quests','Belohnungsquests'],required:['Gerekli','Required','Erforderlich'],'not-announced':['Ayrı attunement duyurulmamış','No separate attunement announced','Keine separate Zugangsquest angekündigt'],unverified:['Doğrulama bekliyor','Verification pending','Prüfung ausstehend'],optional:['Opsiyonel','Optional','Optional'],related:['İlişkili','Related','Zugehörig']};
export default function InstanceAccessPanel({slug,onQuest,onItem}:{slug:string;onQuest:(id:number,name:string)=>void;onItem:(id:number,name:string)=>void}){
 const t=useTranslation(),lang=t('en','tr','de')==='tr'?0:t('en','tr','de')==='de'?2:1;
 const [rows,setRows]=useState<Row[]|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0),[faction,setFaction]=useState<'alliance'|'horde'>('alliance');
 useEffect(()=>{const ac=new AbortController();setRows(null);setError(false);
  fetch('/__everpath/instance-access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug}),signal:ac.signal}).then(async r=>{if(!r.ok)throw Error();return r.json()}).then(r=>{if(ac.signal.aborted)return;if(r.source!=='supabase-archive'||r.slug!==slug||!Array.isArray(r.rows))throw Error();setRows(r.rows)}).catch(()=>{if(!ac.signal.aborted)setError(true)});return()=>ac.abort()
 },[slug,retry]);
 if(rows?.length===0)return null;
 const visible=(rows??[]).filter(r=>r.faction==='both'||r.faction===faction);
 return <section className="dj-access-section" aria-label={t('Entry and progression quests','Giriş ve ilerleme görevleri','Zugangs- und Fortschrittsquests')}>
  <h3>{t('Entry and progression quests','Giriş ve ilerleme görevleri','Zugangs- und Fortschrittsquests')}</h3>
  {error?<p role="alert">{t('Access records could not be loaded.','Giriş kayıtları alınamadı.','Zugangsdaten konnten nicht geladen werden.')} <button type="button" onClick={()=>setRetry(n=>n+1)}>{t('Retry','Tekrar dene','Erneut versuchen')}</button></p>:!rows?<p role="status">{t('Loading quests…','Görevler yükleniyor…','Quests werden geladen…')}</p>:<>
  {rows.some(r=>r.faction!=='both')&&<div className="dj-segments" role="group" aria-label={t('Faction','Taraf','Fraktion')}>{(['alliance','horde'] as const).map(f=><button type="button" key={f} aria-pressed={faction===f} onClick={()=>setFaction(f)}>{f==='alliance'?'Alliance':'Horde'}</button>)}</div>}
  {!visible.length&&<p>{t('No matching quest records.','Bu tarafa ait görev kaydı yok.','Keine passenden Quests.')}</p>}
  {scopes.map(scope=>{const group=visible.filter(r=>r.scope===scope);return group.length>0&&<div key={scope} className="dj-access-group"><h4>{labels[scope][lang]}</h4>{group.map(r=><article key={r.key} className="dj-access-row"><div><strong>{r.quest?.name??r.item?.name??labels[r.requirement][lang]}</strong>{(r.quest||r.item)&&<small> · {labels[r.requirement][lang]}</small>}{r.classes.length>0&&<small> · {r.classes.join(' / ')}</small>}<p>{r.note[lang]}</p></div><div className="dj-access-actions">{r.quest&&<button type="button" onClick={()=>onQuest(r.quest!.id,r.quest!.name)}>{t('Quest chain','Görev zinciri','Questkette')} →</button>}{r.item&&<button type="button" onClick={()=>onItem(Number(r.item!.id),r.item!.name)}>{t('Item details','Eşya detayları','Gegenstandsdetails')} →</button>}</div></article>)}</div>})}
  </>}
 </section>
}
