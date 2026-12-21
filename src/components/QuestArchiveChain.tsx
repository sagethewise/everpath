import {useEffect,useState} from "react";
import {ChevronRight,GitBranch} from "lucide-react";
type Locale="en"|"tr"|"de";
type Node={id:number;name:string;status:string;side:string|null;requiredLevel:number|null;previousDepth:number|null;nextDepth:number|null};
type Edge={fromId:number;toId:number;direction:"previous"|"next";relation:string;source:string|null};
type Graph={source:string;rootId:number;exists:boolean;nodes:Node[];edges:Edge[];truncated:boolean};
const copy={
 en:{title:"Quest chain",before:"Earlier quests",after:"Following quests",current:"Selected quest",loading:"Loading quest chain…",error:"Quest chain unavailable.",retry:"Retry",empty:"No recorded quests",partial:"Partial archive — further links may exist.",branch:"Branches are shown as recorded, not as a fixed play order.",pending:"Reference only",classic:"Classic source",forever:"Forever source",level:"Min. lv."},
 tr:{title:"Görev zinciri",before:"Önceki görevler",after:"Sonraki görevler",current:"Seçili görev",loading:"Görev zinciri yükleniyor…",error:"Görev zinciri alınamadı.",retry:"Tekrar dene",empty:"Kayıtlı görev yok",partial:"Kısmi arşiv — başka bağlantılar bulunabilir.",branch:"Dallar kayıtlı bağlantıları gösterir; kesin oynanış sırası değildir.",pending:"Yalnızca referans",classic:"Classic kaynağı",forever:"Forever kaynağı",level:"Min. sv."},
 de:{title:"Questkette",before:"Vorherige Quests",after:"Folgequests",current:"Ausgewählte Quest",loading:"Questkette wird geladen…",error:"Questkette nicht verfügbar.",retry:"Erneut versuchen",empty:"Keine erfassten Quests",partial:"Teilarchiv — weitere Verknüpfungen möglich.",branch:"Zweige zeigen erfasste Verknüpfungen, keine feste Spielreihenfolge.",pending:"Nur Referenz",classic:"Classic-Quelle",forever:"Forever-Quelle",level:"Mindeststufe"}
};
const relations:Record<string,[string,string,string]>={
 "Complete first":["Before","Önce","Vor"],"One of these first":["One of","Bunlardan biri","Eine davon"],"Must be active":["Active for","Aktif olmalı","Aktiv für"],"Next quest":["Then","Sonra","Dann"],"Offered after":["Offered after","Sonrasında sunulur","Verfügbar nach"],"Quest line":["Related","İlişkili","Verknüpft"],"Chain link":["Linked","Bağlantılı","Verknüpft"]
};
export default function QuestArchiveChain({id,locale,base="",name}:{id:number;locale:Locale;base?:string;name?:string}){
 const t=copy[locale],lang=locale==="en"?0:locale==="tr"?1:2;
 const [graph,setGraph]=useState<Graph|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{const ac=new AbortController();setGraph(null);setError(false);
  fetch('/__everpath/quest-catalogue-detail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,graph:true}),signal:ac.signal}).then(async r=>{if(!r.ok)throw Error();return r.json() as Promise<Graph>}).then(r=>{if(ac.signal.aborted)return;if(r.source!=="supabase-archive"||r.rootId!==id||!Array.isArray(r.nodes)||!Array.isArray(r.edges))throw Error();setGraph(r)}).catch(()=>{if(!ac.signal.aborted)setError(true)});return()=>ac.abort()
 },[id,retry]);
 const nodes=new Map((graph?.nodes??[]).map(n=>[n.id,n]));
 const before=(graph?.nodes??[]).filter(n=>n.id!==id&&n.previousDepth!==null).sort((a,b)=>b.previousDepth!-a.previousDepth!||a.id-b.id);
 const after=(graph?.nodes??[]).filter(n=>n.id!==id&&n.nextDepth!==null).sort((a,b)=>a.nextDepth!-b.nextDepth!||a.id-b.id);
 const link=(n:Node)=>["indexed","detailed"].includes(n.status)?<a href={base+"#/quests/"+n.id}>{n.name}<ChevronRight size={14} aria-hidden="true"/></a>:<span>{n.name} · {t.pending}</span>;
 const section=(rows:Node[],dir:"previous"|"next")=>{
 const depth=(n:Node)=>dir==="previous"?n.previousDepth!:n.nextDepth!;
 return <div className="qa-side"><h4>{dir==="previous"?t.before:t.after} <span>{rows.length}</span></h4>{!rows.length?<small>{t.empty}</small>:<ol className="qa-steps">{[...new Set(rows.map(depth))].map(d=><li key={d} className="qa-stage"><span className="qa-distance" aria-hidden="true">{dir==="previous"?"−":"+"}{d}</span><div>{rows.filter(n=>depth(n)===d).map(n=>{
 const edges=(graph?.edges??[]).filter(e=>e.direction===dir&&(dir==="previous"?e.fromId===n.id:e.toId===n.id));
 const unique=[...new Map(edges.map(e=>[JSON.stringify([e.fromId,e.toId,e.relation,e.source]),e])).values()];
 return <div className="qa-node" key={n.id}>{link(n)}<small>#{n.id}{n.requiredLevel!=null?" · "+t.level+" "+n.requiredLevel:""}{n.side?" · "+n.side:""}</small>{unique.length>0&&<div className="qa-relations">{unique.map((e,i)=>{const other=nodes.get(dir==="previous"?e.toId:e.fromId);return <small key={i} title={e.source??undefined}>{dir==="previous"?"→ ":"← "}{other?.name??""} · {relations[e.relation]?.[lang]??e.relation}{e.source?.includes("CMaNGOS")?" · "+t.classic:""}</small>})}</div>}</div>
 })}</div></li>)}</ol>}</div>
 };
 return <section className="qa-chain" aria-label={t.title}><h3><GitBranch size={17} aria-hidden="true"/>{t.title}</h3>{error?<p role="alert">{t.error} <button type="button" onClick={()=>setRetry(x=>x+1)}>{t.retry}</button></p>:!graph?<p role="status">{t.loading}</p>:!graph.exists?<p>{t.empty}</p>:<>{section(before,"previous")}<div className="qa-selected"><small>{t.current}</small><strong>{nodes.get(id)?.name??name??"#"+id}</strong><small>#{id}</small></div>{section(after,"next")}{(before.length>0||after.length>0)&&<small className="qa-note">{t.branch}</small>}{graph.truncated&&<small role="status" className="qa-note">{t.partial}</small>}</>}</section>
}
