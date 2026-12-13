import {useEffect,useRef,useState} from 'react';
import {GitBranch,ChevronRight,RefreshCw,ArrowDown} from 'lucide-react';
import {useTranslation} from '../lib/language';
type Link={id:number;name:string;relation:string;source:string};
export type QuestChainData={previous:Link[];next:Link[];questLine?:{name:string;part:number|null;of:number|null}|null};
type Node={id:number;name:string;chain:QuestChainData;notImplemented?:boolean;starts?:{name:string;zone:string;instance:string;coordinates?:{x:number;y:number}|null}[];side?:string;requiredLevel?:number|null};
type Edge={from:number;to:number;relation:string;source:string;direction:'previous'|'next'};
type Graph={nodes:Node[];edges:Edge[];pending:number;failed:number;truncated:boolean};
const LIMIT=12;
const edgeKey=(e:Edge)=>e.from+':'+e.to+':'+e.relation+':'+e.source;
export function DungeonQuestChain({root,onQuest}:{root:Node;onQuest:(id:number,name:string)=>void}){
 const t=useTranslation(),[graph,setGraph]=useState<Graph|null>(null),[busy,setBusy]=useState(false),[opened,setOpened]=useState(false);
 const ctrl=useRef<AbortController|null>(null);
 useEffect(()=>()=>ctrl.current?.abort(),[]);
 const relation=(r:string)=>{switch(r.toLowerCase()){case 'complete first':return t('Complete first','Önce tamamla','Zuerst abschließen');case 'must be active':return t('Must be active','Görev aktif olmalı','Muss aktiv sein');case 'offered after':return t('Observed offer order','Gözlemlenen görev sırası','Beobachtete Angebotsreihenfolge');case 'chain link':return t('Chain link','Zincir bağlantısı','Kettenverbindung');case 'quest line':return t('Quest line','Görev dizisi','Questreihe');case 'next quest':return t('Next quest','Sonraki görev','Nächste Quest');default:return r||t('Related','İlişkili','Verknüpft')}};
 async function load(){
  if(busy)return;ctrl.current?.abort();const c=new AbortController();ctrl.current=c;setBusy(true);setOpened(true);
  const nodes=new Map<number,Node>([[root.id,root]]),edges=new Map<string,Edge>(),names=new Map<number,string>([[root.id,root.name]]),attempted=new Set<number>([root.id]);const queue:{id:number;direction:'previous'|'next'}[]=[];const visited=new Set<string>();let failed=0,calls=0;
  // Explore both directions separately. Do not treat a sibling alternative as a prerequisite.
  function discover(n:Node,dir:'previous'|'next'){
   const visit=n.id+':'+dir;if(visited.has(visit))return;visited.add(visit);
   for(const l of n.chain?.[dir]??[]){if(l.id===n.id||!Number.isSafeInteger(l.id)||l.id<=0)continue;names.set(l.id,l.name);const e:Edge=dir==='previous'?{from:l.id,to:n.id,relation:l.relation,source:l.source,direction:dir}:{from:n.id,to:l.id,relation:l.relation,source:l.source,direction:dir};edges.set(edgeKey(e),e);if(!visited.has(l.id+':'+dir))queue.push({id:l.id,direction:dir})}
  }
  function snapshot(){if(c.signal.aborted)return;setGraph({nodes:[...names].map(([id,name])=>nodes.get(id)??{id,name,chain:{previous:[],next:[]}}),edges:[...edges.values()],pending:queue.length,failed,truncated:queue.length>0&&calls>=LIMIT})}
  discover(root,'previous');discover(root,'next');snapshot();
  try{
   while(queue.length&&!c.signal.aborted&&calls<LIMIT){
    const entry=queue.shift()!;if(visited.has(entry.id+':'+entry.direction))continue;
    let n=nodes.get(entry.id);
    if(!n&&!attempted.has(entry.id)){attempted.add(entry.id);calls++;
     try{const r=await fetch('/__everpath/quest-detail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:entry.id}),signal:c.signal});if(!r.ok){failed++;if(r.status===429){snapshot();break}}else{const j=await r.json();if(j.quest?.id===entry.id){n={...j.quest,chain:j.quest.chain??{previous:[],next:[]}};nodes.set(entry.id,n!)}else failed++}}catch{if(!c.signal.aborted)failed++}
    }
    if(n)discover(n,entry.direction);snapshot();
   }
  }finally{if(!c.signal.aborted){snapshot();setBusy(false)}}
 }
 const location=(node:Node)=>{const c=node.starts?.[0];return c?[c.name,c.instance||c.zone,c.coordinates?c.coordinates.x+', '+c.coordinates.y:''].filter(Boolean).join(' · '):''};
 const edgeRows=(dir:'previous'|'next')=>graph?.edges.filter(e=>e.direction===dir)??[];
 const edgeList=(dir:'previous'|'next')=>edgeRows(dir).map(e=>{const from=graph?.nodes.find(n=>n.id===e.from),to=graph?.nodes.find(n=>n.id===e.to);return <div key={edgeKey(e)} className="dj-chain-edge"><button onClick={()=>onQuest(e.from,from?.name??'Quest #'+e.from)}><strong>{from?.name??'Quest #'+e.from}</strong>{location(from??root)&&<small>{location(from??root)}</small>}</button><div className="dj-chain-relation"><ArrowDown size={15}/><span>{relation(e.relation)}{e.source?' · '+e.source:''}</span></div><button onClick={()=>onQuest(e.to,to?.name??'Quest #'+e.to)}><strong>{to?.name??'Quest #'+e.to}</strong>{location(to??root)&&<small>{location(to??root)}</small>}{to?.notImplemented&&<small>{t('Not implemented','Oynanabilir değil','Nicht implementiert')}</small>}</button></div>});
 return <div className="dj-full-chain"><button type="button" className="dj-chain-load" disabled={busy} onClick={()=>{if(graph&&!busy){setOpened(v=>!v)}else void load()}}><GitBranch size={17}/>{busy?t('Loading chain…','Zincir yükleniyor…','Kette wird geladen…'):opened?t('Hide chain connections','Zincir bağlantılarını gizle','Kettenverbindungen ausblenden'):t('Explore full quest chain','Tüm görev zincirini incele','Gesamte Questkette erkunden')}<ChevronRight size={16}/></button>
 {opened&&graph&&<div><p className="dj-credit">{t('API-reported connections, not a mandatory linear order. Alternative paths may exist.','API’nin bildirdiği bağlantılar; zorunlu tek bir sıra değildir. Alternatif yollar olabilir.','API-gemeldete Verbindungen, keine zwingende lineare Reihenfolge. Alternativen sind möglich.')}</p>
 <div className="dj-chain-root"><strong>{root.name}</strong><small>{graph.nodes.length} {t('linked quest records','bağlı görev kaydı','verknüpfte Quests')}</small></div>
 {edgeRows('previous').length>0&&<><h4>{t('Earlier connections','Önceki bağlantılar','Frühere Verbindungen')}</h4>{edgeList('previous')}</>}{edgeRows('next').length>0&&<><h4>{t('Following connections','Sonraki bağlantılar','Folgende Verbindungen')}</h4>{edgeList('next')}</>}
 {busy&&<p role="status">{t('Fetching connected quest details…','Bağlı görev detayları alınıyor…','Verknüpfte Questdetails werden geladen…')}</p>}
 {!busy&&(graph.truncated||graph.failed>0||graph.pending>0)&&<div className="dj-notice">{t('Partial chain: request limit or unavailable details. Open any quest to explore further.','Kısmi zincir: istek sınırı veya eksik detaylar. Devamını görmek için bir görevi aç.','Teilweise Kette: Anfragelimit oder fehlende Details. Eine Quest öffnen, um weiter zu erkunden.')}<button type="button" onClick={()=>void load()}><RefreshCw size={14}/> {t('Retry','Tekrar dene','Erneut versuchen')}</button></div>}
 </div>}</div>
}
