import {useEffect,useState} from 'react';
import {questStory,type StoryGraph,type StoryQuest,type StoryStep,type StoryTrack} from '../lib/quest-story.mjs';
import {useTranslation} from '../lib/language';
import {AllianceMark,HordeMark} from './FactionMarks';
import './QuestStory.css';
const classNames:Record<string,[string,string]>={druid:['Druid','Druide'],hunter:['Hunter','Jäger'],mage:['Mage','Magier'],paladin:['Paladin','Paladin'],priest:['Priest','Priester'],rogue:['Rogue','Schurke'],shaman:['Shaman','Schamane'],warlock:['Warlock','Hexenmeister'],warrior:['Warrior','Krieger']};
export function useClassName(){const t=useTranslation();return (v?:string)=>{const n=v?classNames[v]:undefined;return n?t(n[0],n[0],n[1]):null}}
const amount=(g:{name:string;count:number})=>(g.count>1?g.count+' ':'')+g.name;
/** A quest's chain as numbered steps, each with who gives it and what it asks for. Hidden when nothing is recorded. */
export function QuestStory({id}:{id:number}){
 const t=useTranslation(),className=useClassName(),[graph,setGraph]=useState<(StoryGraph&{exists:boolean})|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{const ac=new AbortController();setGraph(null);setError(false);
  fetch('/__everpath/quest-catalogue-detail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,graph:true}),signal:ac.signal}).then(async r=>{if(!r.ok)throw Error();return r.json()}).then(r=>{if(ac.signal.aborted)return;if(r.source!=='supabase-archive'||r.rootId!==id||!Array.isArray(r.nodes)||!Array.isArray(r.edges))throw Error();setGraph(r)}).catch(()=>{if(!ac.signal.aborted)setError(true)});
  return()=>ac.abort();
 },[id,retry]);
 const title=t('Quest chain','Görev zinciri','Questreihe');
 if(error)return <section className="ep-record-section"><h2>{title}</h2><p role="alert">{t('The chain could not be loaded.','Zincir yüklenemedi.','Die Questreihe konnte nicht geladen werden.')} <button type="button" onClick={()=>setRetry(n=>n+1)}>{t('Retry','Tekrar dene','Erneut versuchen')}</button></p></section>;
 if(!graph)return <section className="ep-record-section" aria-busy="true"><h2>{title}</h2><p role="status">{t('Loading the chain…','Zincir yükleniyor…','Questreihe wird geladen…')}</p></section>;
 if(!graph.exists)return null;
 const {tracks,earlier,later}=questStory(graph),root=graph.nodes.find(n=>n.id===id);
 if(!tracks.length||!root)return null;
 const split=tracks.length>1||tracks[0].side!==null&&root.side!==tracks[0].side;
 const link=(q:StoryQuest,label=q.name)=>q.status==='detailed'||q.status==='indexed'?<a href={'/quests/'+q.id}>{label}</a>:<span>{label}</span>;
 const details=(q:StoryQuest)=>q.step&&<>{(q.step.giver||q.step.place)&&<small>{[q.step.giver,q.step.place].filter(Boolean).join(' · ')}</small>}{q.step.goals.length>0&&<small className="is-goal">{q.step.goals.map(amount).join(', ')}</small>}</>;
 const entry=(versions:StoryQuest[])=>{
  const [first]=versions;if(versions.length===1)return <div className="ep-qchain-quest" key={first.id}><strong>{link(first)}</strong>{details(first)}</div>;
  const classes=versions.every(v=>v.heroClass),labels=versions.map((v,i)=>className(v.heroClass)??String(i+1)),byLabel=versions.map((v,i)=>({v,label:labels[i]})).filter((x,i)=>!classes||labels.indexOf(x.label)===i);
  return <div className="ep-qchain-quest" key={first.id}><strong>{classes?first.name:link(first)}</strong>{first.step&&<small>{[first.step.giver,first.step.place].filter(Boolean).join(' · ')}</small>}<small className="is-versions">{classes?t('Your class:','Sınıfın:','Deine Klasse:'):t('Versions:','Sürümleri:','Fassungen:')} {byLabel.map(({v,label})=><span key={v.id}>{link(v,label)}</span>)}</small></div>;
 };
 const list=(steps:StoryStep[],start:number)=><ol className="ep-qchain-steps" start={start}>{steps.map((s,i)=><li key={i}><span className="ep-qchain-number" aria-hidden="true">{start+i}</span><div>{s.quests.length>1&&<small className="is-hint">{s.choice?t('One of these is enough','Bunlardan biri yeterli','Eine davon genügt'):t('The chain branches here','Zincir burada kollara ayrılıyor','Die Reihe verzweigt sich hier')}</small>}{s.quests.map(entry)}</div></li>)}</ol>;
 const position=(track:StoryTrack)=>{
  const at=track.before.length+1,total=at+track.after.length,more=earlier||later;
  if(total===1)return null;
  if(earlier)return t(`At least ${at-1} quests come before this one.`,`Bu görevden önce en az ${at-1} adım var.`,`Vor dieser Quest liegen mindestens ${at-1} Schritte.`);
  return more?t(`This quest is step ${at} of a chain with at least ${total} steps.`,`Bu görev, en az ${total} adımlık zincirin ${at}. adımı.`,`Diese Quest ist Schritt ${at} einer Reihe mit mindestens ${total} Schritten.`):t(`This quest is step ${at} of ${total}.`,`Bu görev, ${total} adımlık zincirin ${at}. adımı.`,`Diese Quest ist Schritt ${at} von ${total}.`);
 };
 const oneFaction=root.side==='Alliance'||root.side==='Horde'?root.side:null;
 return <section className={'ep-record-section ep-qchain'+(tracks.length>1?' is-split':'')}><h2>{title}</h2>
  <p className="ep-qchain-intro">{tracks.length===1&&position(tracks[0])} {split?t('The two factions do not take the same steps, so each has its own list.','İki tarafın adımları aynı değil, bu yüzden ayrı ayrı yazılı.','Die Schritte der beiden Fraktionen unterscheiden sich, deshalb stehen sie getrennt.'):oneFaction&&(oneFaction==='Alliance'?t('Only Alliance steps are listed.','Yalnızca Alliance adımları yazılı.','Aufgeführt sind nur Schritte der Allianz.'):t('Only Horde steps are listed.','Yalnızca Horde adımları yazılı.','Aufgeführt sind nur Schritte der Horde.'))}{' '}{t('Under each quest you see who gives it, where, and what it asks for.','Her görevin altında kimin nerede verdiği ve senden ne istediği yazıyor.','Unter jeder Quest steht, wer sie wo vergibt und was sie verlangt.')}</p>
  <div className="ep-qchain-tracks">{tracks.map(track=>{const at=track.before.length+1;return <div className="ep-qchain-track" key={track.side??'all'}>
   {split&&<h3 className="ep-qchain-side">{track.side==='Horde'?<HordeMark size={22}/>:<AllianceMark size={22}/>}{track.side==='Horde'?t('Horde','Horde','Horde'):t('Alliance','Alliance','Allianz')}</h3>}
   {tracks.length>1&&<p className="ep-qchain-intro">{position(track)}</p>}
   {track.before.length>0&&<><h3>{t('Before this quest','Bu görevden önce','Vor dieser Quest')}</h3>{list(track.before,1)}</>}
   <div className="ep-qchain-current" aria-current="step"><span className="ep-qchain-number" aria-hidden="true">{at}</span><strong>{root.name}</strong><small>{t('You are here','Şu an baktığın görev','Diese Quest')}</small></div>
   {track.after.length>0&&<><h3>{t('After this quest','Bu görevden sonra','Nach dieser Quest')}</h3>{list(track.after,at+1)}</>}
   {later&&<p className="ep-qchain-intro">{t('The chain goes on from here. Open the last quest to see the next steps.','Zincir buradan sonra da sürüyor. Devamı için son görevi aç.','Die Reihe geht danach weiter. Öffne die letzte Quest, um die nächsten Schritte zu sehen.')}</p>}
  </div>})}</div>
 </section>;
}
