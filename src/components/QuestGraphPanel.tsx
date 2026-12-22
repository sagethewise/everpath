import QuestRoutePanel from "./QuestRoutePanel";
import {Fragment,useEffect,useMemo,useState} from "react";
import {ChevronDown,ChevronRight,ArrowDown,GitBranch} from 'lucide-react';
import {questChainStages} from '../lib/quest-chain-layout.mjs';
import {questStep} from '../data/quest-preparation';
import './QuestGraphPanel.css';
import {useTranslation} from '../lib/language';
type Node={id:number;name:string;status:"indexed"|"detailed"|"reference"|"not-implemented";side:string|null;requiredLevel:number|null;previousDepth:number|null;nextDepth:number|null;classes:string[]};
type Edge={fromId:number;toId:number;reportedBy:number;direction:"previous"|"next";relation:string;source:string|null};
type Graph={source:string;rootId:number;exists:boolean;nodes:Node[];edges:Edge[];nodeCount:number;edgeCount:number;referenceCount:number;indexedCount:number;truncated:boolean};
const words={
 tr:{title:"Görev zinciri yolculuğu",loading:"Zincir arşivi okunuyor…",error:"Zincir arşivi alınamadı.",missing:"Katalogda doğrulanmış görev yok.",empty:"Kayıtlı zincir bağlantısı yok; başka bağlantılar bulunabilir.",notice:"Arşivdeki bağlantılar, zorunlu tek bir sıra değildir. Alternatifler ve kaynak farkları korunur.",partial:"Zincir kısmi: derinlik veya kayıt sınırına ulaşıldı. Devamı için bağlı görevi aç.",ref:"Katalogda eksik veya uygulanmamış referans",indexed:"Detay bekliyor",notImplemented:"Uygulanmamış",reference:"Yalnızca referans",all:"Tümü",previous:"Önceki bağlantılar",next:"Sonraki bağlantılar",nodes:"Görev",edges:"Bağlantı",alternatives:"Alternatif ön koşullar — bunlardan biri",from:"Başlangıç",to:"Hedef",level:"Min. seviye",classRef:"Sınıf referansı",more:"Daha fazla",retry:"Yeniden dene",relation:"İlişki",noFilter:"Bu yönde kayıt yok."},
 en:{title:"Quest chain journey",loading:"Reading chain archive…",error:"Chain archive unavailable.",missing:"No canonical catalogue quest.",empty:"No saved chain links; other connections may exist.",notice:"Archived links are not a mandatory linear order. Alternatives and source differences are preserved.",partial:"Partial chain: depth or record limit reached. Open a linked quest to explore further.",ref:"Missing or unimplemented catalogue reference",indexed:"Details pending",notImplemented:"Not implemented",reference:"Reference only",all:"All",previous:"Earlier connections",next:"Following connections",nodes:"Quests",edges:"Links",alternatives:"Alternative prerequisites — one of these",from:"From",to:"Target",level:"Min. level",classRef:"Class reference",more:"Show more",retry:"Retry",relation:"Relation",noFilter:"No records in this direction."},
 de:{title:"Questketten-Verlauf",loading:"Questkette wird geladen…",error:"Questkettenarchiv nicht verfügbar.",missing:"Keine kanonische Quest im Katalog.",empty:"Keine gespeicherten Verknüpfungen; weitere können existieren.",notice:"Archivverknüpfungen sind keine zwingende lineare Reihenfolge. Alternativen und Quellenunterschiede bleiben erhalten.",partial:"Teilweise Kette: Tiefen- oder Datensatzgrenze erreicht. Verknüpfte Quest öffnen, um weiterzugehen.",ref:"Fehlende oder nicht implementierte Katalogreferenz",indexed:"Details ausstehend",notImplemented:"Nicht implementiert",reference:"Nur Referenz",all:"Alle",previous:"Frühere Verknüpfungen",next:"Folgende Verknüpfungen",nodes:"Quests",edges:"Verknüpfungen",alternatives:"Alternative Voraussetzungen — eine davon",from:"Von",to:"Ziel",level:"Mindeststufe",classRef:"Klassenreferenz",more:"Mehr anzeigen",retry:"Erneut versuchen",relation:"Beziehung",noFilter:"Keine Einträge in dieser Richtung."}
};
const relations:Record<string,[string,string,string]>={"Complete first":["Önce tamamla","Complete first","Zuerst abschließen"],"One of these first":["Önce bunlardan biri","One of these first","Zuerst eine davon"],"Must be active":["Aktif olmalı","Must be active","Muss aktiv sein"],"Next quest":["Sonraki görev","Next quest","Nächste Quest"],"Offered after":["Sonrasında sunulur","Offered after","Danach verfügbar"],"Quest line":["Görev dizisi","Quest line","Questreihe"],"Chain link":["Zincir bağlantısı","Chain link","Kettenverknüpfung"]};
type DirectLink={id:number;name:string;relation:string;source:string};
export default function QuestGraphPanel({id,onQuest,legacyKey,initialLevel,initialFaction,initialOpen=false,showProgress=false,inline=false,direct}:{id:number;initialOpen?:boolean;showProgress?:boolean;inline?:boolean;direct?:{previous:DirectLink[];next:DirectLink[]};legacyKey?:string;initialLevel?:number;initialFaction?:string;onQuest?:(id:number,name:string)=>void}){
 const translate=useTranslation(),locale=translate('en','tr','de') as keyof typeof words,t=words[locale],lang=locale==='tr'?0:locale==='en'?1:2;
 const [open,setOpen]=useState(initialOpen||inline),[graph,setGraph]=useState<Graph|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0),[direction,setDirection]=useState<"previous"|"next">("previous"),[limit,setLimit]=useState(20);
 useEffect(()=>{if(!open)return;const ac=new AbortController();setGraph(null);setError(false);
 fetch('/__everpath/quest-catalogue-detail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,graph:true}),signal:ac.signal}).then(async r=>{if(!r.ok)throw Error();return r.json()}).then(r=>{if(ac.signal.aborted)return;if(r.source!=="supabase-archive"||r.rootId!==id||!Array.isArray(r.nodes)||!Array.isArray(r.edges))throw Error();setGraph(r)}).catch(()=>{if(!ac.signal.aborted)setError(true)});return()=>ac.abort()
 },[id,open,retry]);
 const nodes=useMemo(()=>new Map((graph?.nodes??[]).map(n=>[n.id,n])),[graph]);
 const groups=useMemo(()=>{
  const grouped=new Map<string,Edge[]>();
  for(const e of graph?.edges??[]){if(e.direction!==direction)continue;
   const k=e.relation==="One of these first"?JSON.stringify([e.direction,"alt",e.toId,e.source]):e.direction+":"+e.reportedBy+":"+e.relation;
   const group=grouped.get(k)??[];group.push(e);grouped.set(k,group)
  }
  const distance=(e:Edge)=>{const n=nodes.get(e.reportedBy);return (e.direction==="previous"?n?.previousDepth:n?.nextDepth)??99};
  return [...grouped.entries()].sort((a,b)=>distance(a[1][0])-distance(b[1][0])||a[0].localeCompare(b[0]));
 },[graph,direction,nodes]);
 const directionEdges=(graph?.edges??[]).filter(e=>e.direction===direction);
 const stages=questChainStages(directionEdges,id,direction);
 // Both directions share one numbering, so the selected quest keeps its number.
 const earlier=questChainStages((graph?.edges??[]).filter(e=>e.direction==='previous'),id,'previous')?.length??1,first=direction==='next'?earlier:1;
 const stageLabel=(ids:number[],choice:boolean)=>{const sides=ids.map(v=>nodes.get(v)?.side?.toLowerCase());return choice?translate('One of these is enough','Bunlardan biri yeterli','Eine davon genügt'):sides.includes('alliance')&&sides.includes('horde')&&sides.every(v=>v==='alliance'||v==='horde')?translate('Depends on your faction','Tarafına göre değişir','Hängt von deiner Fraktion ab'):translate('Several quests at this step','Bu adımda birden fazla görev var','Mehrere Quests in diesem Schritt')};
 const relation=(name:string)=>relations[name]?.[lang]??name;
 const count=(d:"previous"|"next")=>new Set([...(graph?.edges??[]).filter(e=>e.direction===d).map(e=>d==="previous"?e.fromId:e.toId),...(direct?.[d]??[]).map(e=>e.id)]).size;
 const remaining=(direct?.[direction]??[]).filter(l=>!directionEdges.some(e=>(direction==="previous"?e.fromId:e.toId)===l.id&&(direction==="previous"?e.toId:e.fromId)===id&&e.relation===l.relation));
 const node=(qid:number)=>{
  const n=nodes.get(qid);if(!n)return <span>#{qid}</span>;
  const step=questStep(qid),active=n.status==="detailed"||n.status==="indexed",current=n.id===id;
  const meta=[n.side?.toLowerCase()==='both'?translate('Both factions','İki taraf','Beide Fraktionen'):n.side,n.requiredLevel!==null?t.level+" "+n.requiredLevel:null,n.status!=="detailed"?(n.status==="indexed"?t.indexed:n.status==="reference"?t.reference:t.notImplemented):null,n.classes.length?t.classRef+": "+n.classes.join(" / "):null].filter(Boolean).join(" · ");
  return <div className={"ep-chain-node"+(current?" is-current":"")} aria-current={current?"step":undefined}><div className="ep-chain-node-title">{current?<strong>{n.name}</strong>:active?(onQuest?<button type="button" onClick={()=>onQuest(n.id,n.name)}>{n.name}<ChevronRight size={14}/></button>:<a href={"/quests/"+n.id}>{n.name}<ChevronRight size={14}/></a>):<strong>{n.name}</strong>}<small>#{n.id}</small>{current&&<span className="ep-chain-current">{translate('Current quest','Mevcut görev','Aktuelle Quest')}</span>}</div>{meta&&<small className="ep-chain-meta">{meta}</small>}{step&&<small className="ep-chain-meta">{[step.npcs?.join(', '),step.place,step.zone,step.coordinates?.join(', ')].filter(Boolean).join(' · ')}</small>}</div>;
 };
 const fallback=remaining.length>0&&<div className="ep-chain-direct"><small>{translate('Direct quest references','Doğrudan görev referansları','Direkte Questreferenzen')}</small>{remaining.map((l,i)=><div className="ep-chain-direct-row" key={l.id+":"+i}>{onQuest?<button type="button" onClick={()=>onQuest(l.id,l.name)}>{l.name}<ChevronRight size={14}/></button>:<a href={"/quests/"+l.id}>{l.name}<ChevronRight size={14}/></a>}<small>{relation(l.relation)} · #{l.id}</small></div>)}</div>;
 return <section className={"ep-quest-graph"+(inline?" ep-quest-graph-inline":"")} aria-label={t.title}>
 {inline?<h4 className="ep-chain-heading">{t.title}</h4>:<button type="button" className="ep-quest-graph-toggle" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><span>{t.title}</span><ChevronDown size={18}/></button>}
 {open&&<div className="ep-chain-content">
 {graph?.exists&&showProgress&&<QuestRoutePanel key={id} graph={graph} id={id} locale={locale} legacyKey={legacyKey} initialLevel={initialLevel} initialFaction={initialFaction} onQuest={onQuest}/>}
 {graph?.exists&&<div className="ep-chain-overview"><span>{graph.nodes.length} {t.nodes} · {graph.edges.length} {t.edges}</span>{graph.referenceCount>0&&<small>{graph.referenceCount} · {t.ref}</small>}{graph.indexedCount>0&&<small>{graph.indexedCount} · {t.indexed}</small>}</div>}
 {(graph?.exists||direct)&&<div className="quest-chain-directions" role="group" aria-label={t.relation}>{(["previous","next"] as const).map(d=><button type="button" key={d} aria-pressed={direction===d} onClick={()=>{setDirection(d);setLimit(20)}}>{t[d]} <span>{count(d)}</span></button>)}</div>}
 {error?<div className="ep-chain-message" role="alert">{t.error} <button type="button" onClick={()=>setRetry(n=>n+1)}>{t.retry}</button></div>:!graph?<p className="ep-chain-message" role="status">{t.loading}</p>:!graph.exists?<p className="ep-chain-message">{t.missing}</p>:<>
 {stages?<ol className="ep-chain-timeline" start={first}>{stages.map((stage,i)=><li key={stage.ids.join('-')} value={first+i}>{i>0&&<div className="ep-chain-connector"><ArrowDown size={14}/><span>{stage.relations.map(relation).join(' / ')}</span></div>}<div className="ep-chain-step"><span className={'ep-chain-number'+(stage.ids.includes(id)?' is-current':'')} aria-hidden="true">{first+i}</span><div>{stage.ids.length>1&&<small className="ep-chain-step-label">{stageLabel(stage.ids,stage.choice)}</small>}{stage.ids.map(v=><Fragment key={v}>{node(v)}</Fragment>)}</div></div></li>)}</ol>:groups.slice(0,limit).map(([key,rows])=>{const first=rows[0],alt=first.relation==="One of these first";return <div key={key} className="ep-chain-relation-group"><div className="ep-chain-relation-label"><GitBranch size={13}/>{alt?t.alternatives:relation(first.relation)}</div>{alt?<><div className="ep-chain-branch-target"><small>{t.to}</small>{node(first.toId)}</div><ul className="ep-chain-branches">{rows.map((e,i)=><li key={i}>{node(e.fromId)}</li>)}</ul></>:<ul className="ep-chain-links">{rows.map((e,i)=><li key={i}>{node(e.fromId)}<ChevronRight className="ep-chain-arrow" size={16}/>{node(e.toId)}</li>)}</ul>}</div>})}
 {!directionEdges.length&&!remaining.length&&<p className="ep-chain-message">{graph.edges.length?t.noFilter:t.empty}</p>}
 {!stages&&groups.length>limit&&<button className="ep-chain-more" type="button" onClick={()=>setLimit(n=>n+20)}>{t.more} · {limit}/{groups.length}</button>}
 {graph.truncated&&<p className="ep-chain-message" role="status">{t.partial}</p>}
 {(!stages&&directionEdges.length>0||stages?.some(v=>v.ids.length>1))&&<p className="ep-chain-note">{t.notice}</p>}
 </>}{fallback}
 </div>}</section>
}
