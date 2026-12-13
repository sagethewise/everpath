import {useEffect,useMemo,useState} from 'react';
import {Swords,Shield,Heart,Crosshair,ArrowUpRight,Info} from 'lucide-react';
import {useTranslation} from '../lib/language';
type Ability={id:number|null;name:string;description:string;source:string;interruptible:boolean|null;dispellable:boolean|null};
export type StrategyBoss={id:number|null;name:string;abilities?:Ability[];source?:string};
type LocalText=string[];
type RoleTip={role:string;tip:LocalText};
type Mechanic={name:string;value?:string;tip?:LocalText};
type EditorialBoss={name:string;wing?:string;tip?:LocalText|null;summary?:LocalText;abilities?:string;source?:string;evidence?:string;mechanics?:Mechanic[];roles?:RoleTip[];phases?:{name:string;value?:string;tip?:LocalText;roles?:RoleTip[]}[];consumable?:string};
type Guide={slug:string;name:string;source_commit:string;updated_at:string;payload:{bosses?:EditorialBoss[];note?:LocalText;notice?:LocalText;prep?:LocalText[];sources?:string[][];classic?:boolean}};
type GuideResult={status:string;guides:Guide[]};
const norm=(s:string)=>s.toLowerCase().replace(/\s*\(rare\)\s*$/i,'').replace(/[^a-z0-9]/g,'');
export function DungeonBossStrategy({instance,bosses,loading}:{instance:{name:string;kind:string;sourceUrl:string};bosses:StrategyBoss[];loading:boolean}){
 const t=useTranslation(),[role,setRole]=useState('all'),[data,setData]=useState<GuideResult|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const local=(v?:LocalText|null)=>v?.length?t(v[1]??v[0]??'',v[0]??v[1]??'',v[2]??v[1]??v[0]??''):'';
 useEffect(()=>{const ctrl=new AbortController();setData(null);setError(false);fetch('/__everpath/instance-guide',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:instance.name}),signal:ctrl.signal}).then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).then(d=>{if(!ctrl.signal.aborted)setData(d)}).catch(()=>{if(!ctrl.signal.aborted)setError(true)});return()=>ctrl.abort()},[instance.name,retry]);
 const merged=useMemo(()=>{const editorial=(data?.guides??[]).flatMap(g=>(g.payload.bosses??[]).map(e=>({e,guide:g})));const used=new Set<string>();const result=bosses.map(b=>{const match=editorial.find(x=>norm(x.e.name)===norm(b.name));if(match)used.add(norm(match.e.name));return {boss:b,editorial:match?.e,guide:match?.guide}});for(const x of editorial){const k=norm(x.e.name);if(!used.has(k)){used.add(k);result.push({boss:{id:null,name:x.e.name,abilities:[]},editorial:x.e,guide:x.guide})}}return result},[data,bosses]);
 const roles=[{key:'tank',label:'Tank',icon:Shield},{key:'heal',label:t('Healer','Healer','Heiler'),icon:Heart},{key:'dps',label:'DPS',icon:Crosshair}] as const;
 const roleMatch=(r:string)=>role==='all'||r.toLowerCase()==='group'||(role==='tank'&&/tank/i.test(r))||(role==='heal'&&/heal/i.test(r))||(role==='dps'&&/dps/i.test(r));
 const roleCards=(rows:RoleTip[])=>rows.filter(r=>roleMatch(r.role)&&local(r.tip)).map((r,i)=><div key={i}><strong>{r.role}</strong><p>{local(r.tip)}</p></div>);
 const scope=(e:string|undefined)=>e==='early-observation'?t('Early encounter observations','İlk savaş gözlemleri','Erste Kampfbeobachtungen'):e==='provisional-guide'?t('Provisional guide · verification pending','Ön taktik · doğrulama bekleniyor','Vorläufig · Prüfung ausstehend'):e==='classic-reference'?t('Classic reference · may differ in Forever','Classic referansı · Forever’da farklı olabilir','Classic-Referenz · kann in Forever abweichen'):t('Editorial guide reference','Editoryal rehber referansı','Redaktionelle Guide-Referenz');
 const known=merged.filter(x=>x.editorial||x.boss.abilities?.length).length;
 return <section className="dj-strategy"><div className="dj-quest-intro"><div><h3>{t('Encounter strategy','Boss taktikleri','Kampfstrategien')}</h3><p>{t('Shared Dungeon Diaries guides, supplemented by live API abilities.','Ortak Dungeon Diaries rehberleri, canlı API yetenekleriyle desteklenir.','Gemeinsame Dungeon-Diaries-Guides, ergänzt durch Live-API-Fähigkeiten.')}</p></div><strong>{known} / {merged.length}</strong></div>
 {(!data&&!error)&&<p role="status" className="dj-empty">{t('Loading shared guides…','Ortak rehberler yükleniyor…','Gemeinsame Guides werden geladen…')}</p>}
 {(error||data?.status==='unavailable'||data?.status==='not-configured')&&<p className="dj-notice">{t('Shared guide unavailable. Live abilities remain visible.','Ortak rehber alınamadı. Canlı yetenekler görünür kalır.','Gemeinsamer Guide nicht verfügbar. Live-Fähigkeiten bleiben sichtbar.')} <button onClick={()=>setRetry(v=>v+1)}>{t('Retry','Tekrar dene','Erneut versuchen')}</button></p>}
 {data?.guides.map(g=><aside key={g.slug} className="dj-strategy-note"><Info size={18}/><div><strong>{g.name} · Dungeon Diaries</strong>{local(g.payload.notice)&&<p>{local(g.payload.notice)}</p>}{local(g.payload.note)&&<p>{local(g.payload.note)}</p>}{g.payload.prep?.map((p,i)=><p key={i}>{local(p)}</p>)}<small>{t('Shared database','Ortak veritabanı','Gemeinsame Datenbank')} · {g.source_commit.slice(0,7)} · {new Date(g.updated_at).toLocaleDateString()}</small></div></aside>)}
 <div className="dj-segments" role="group" aria-label={t('Role','Rol','Rolle')}>{[['all',t('All roles','Tüm roller','Alle Rollen')],...roles.map(r=>[r.key,r.label])].map(([k,label])=><button key={k} aria-pressed={role===k} onClick={()=>setRole(k)}>{label}</button>)}</div>
 {!merged.length&&!loading&&data&&<p className="dj-empty">{t('No boss records available yet.','Henüz boss kaydı bulunmuyor.','Noch keine Bossdaten verfügbar.')}</p>}
 {merged.map(({boss:b,editorial:e,guide:g},i)=><details className="dj-boss dj-strategy-boss" key={(b.id??b.name)+':'+i} open={i===0||undefined}><summary><Swords size={17}/><strong>{b.name}{e?.wing?' · '+e.wing:''}</strong><span>{e?t('Guide','Rehber','Guide'):b.abilities?.length?t('API abilities','API yetenekleri','API-Fähigkeiten'):t('Pending data','Veri bekleniyor','Daten fehlen')}</span></summary><div className="dj-strategy-body">
 {e&&<><p className="dj-credit">Dungeon Diaries · {scope(e.evidence)}{b.id===null?' · '+t('Guide-listed encounter','Rehberde listelenen boss','Im Guide gelisteter Boss'):''}</p>{local(e.summary)&&<p>{local(e.summary)}</p>}{local(e.tip)&&<p>{local(e.tip)}</p>}{e.abilities&&<p><strong>{t('Mechanics','Mekanikler','Mechaniken')}:</strong> {e.abilities}</p>}
 {e.mechanics?.map((m,j)=><div className="dj-strategy-ability" key={j}><strong>{m.name}{m.value&&m.value!=='—'?' · '+m.value:''}</strong>{local(m.tip)&&<p>{local(m.tip)}</p>}</div>)}
 {e.roles?.length?<div className="dj-strategy-roles">{roleCards(e.roles)}</div>:null}
 {e.phases?.map((p,j)=><div className="dj-strategy-ability" key={j}><strong>{p.name}{p.value?' · '+p.value:''}</strong><p>{local(p.tip)}</p>{p.roles?.length?<div className="dj-strategy-roles">{roleCards(p.roles)}</div>:null}</div>)}
 {e.consumable&&<p>{t('Suggested consumable','Önerilen sarf malzemesi','Empfohlenes Verbrauchsgut')}: {e.consumable}</p>}
 {e.source&&<a className="dj-atlas-link" href={e.source} target="_blank" rel="noreferrer">{t('Strategy source','Taktik kaynağı','Strategiequelle')} <ArrowUpRight size={14}/></a>}
 {g?.payload.sources?.length?<details><summary>{t('Guide sources','Rehber kaynakları','Guide-Quellen')}</summary>{g.payload.sources.map(([name,url],j)=><p key={j}><a href={url} target="_blank" rel="noreferrer">{name}</a></p>)}</details>:null}</>}
 {b.abilities?.length?<><h4>{t('API-reported abilities','API yetenekleri','API-Fähigkeiten')}</h4>{b.abilities.map((a,j)=><div className="dj-strategy-ability" key={a.id??j}><strong>{a.name}</strong>{a.description&&<p>{a.description}</p>}<small>{[a.interruptible===true?t('Interruptible','Interrupt edilebilir','Unterbrechbar'):'',a.dispellable===true?t('Dispellable','Dispel edilebilir','Bannbar'):'',a.source||'ForeverDB API'].filter(Boolean).join(' · ')}</small></div>)}</>:null}
 {!e&&!b.abilities?.length&&<p className="dj-empty">{t('No verified mechanics available.','Doğrulanmış mekanik mevcut değil.','Keine verifizierten Mechaniken verfügbar.')}</p>}
 </div></details>)}
 <p className="dj-credit"><a href="https://zindangunlukleri.com/" target="_blank" rel="noreferrer">Dungeon Diaries</a> · {t('Shared editorial content','Ortak editoryal içerik','Gemeinsame redaktionelle Inhalte')}</p>
 </section>
}
