import {normalizeAtlas} from '../lib/atlas-model.mjs';
import type {AtlasEntry,AtlasZone} from '../data/atlas';
import type {QuestContact,QuestDetail} from '../data/atlas-details';
import {questContactPin} from '../lib/quest-map.mjs';
import {LookupState} from './AtlasDetailParts';
type Props={entry:AtlasEntry;quest:QuestDetail|null;loading:boolean;error:string;retry:()=>void;zones:AtlasZone[];onQuest:(id:number,name:string)=>void;onContact:(c:QuestContact,phase:'starts'|'ends')=>void;phase:'starts'|'ends';activeContact:QuestContact|null};
export function QuestDetails({entry,quest,loading,error,retry,zones,onQuest,onContact,phase,activeContact}:Props){
 return <section className="ep-atlas-detail-block" aria-label="Quest journey">
  <h3>Quest journey</h3><LookupState loading={loading} error={error} retry={retry}/>
  {quest&&<><p>{quest.level!==null?`Quest level ${quest.level}`:'Quest level not reported'}{quest.requiredLevel!==null?` · Requires character level ${quest.requiredLevel}`:''}{quest.side?` · ${quest.side}`:''}</p>
   {(['starts','ends'] as const).map(field=><section key={field} className="ep-detail-subsection"><h4>{field==='starts'?'Starts with':'Turn in to'}</h4>{quest[field].length?quest[field].map((c,index)=>{const target=zones.find(z=>normalizeAtlas(z.name)===normalizeAtlas(c.zone));const pin=target?questContactPin(c,target,entry):null;return <div className="ep-detail-contact" key={`${c.id}:${c.zone}:${index}`}><strong>{c.name||'Quest map marker'}</strong><span>{c.instance?`Inside ${c.instance}`:c.zone||'Location not reported'}{c.type?` · ${c.type}`:''}</span>{c.coordinates&&!c.instance&&<small>{c.coordinates.x.toFixed(1)}, {c.coordinates.y.toFixed(1)} · source position</small>}{pin?<button aria-pressed={phase===field&&activeContact===c} onClick={()=>onContact(c,field)}>{phase===field&&activeContact===c?'Showing':'Show'} {field==='starts'?'start':'turn-in'} on {target!.name} map</button>:<small>{c.instance?'An instance position is not pinned on the outdoor map.':target?'This position cannot be shown on this region map.':'A matching local map is not available.'}</small>}<small>{c.source}</small></div>}):<p>Contact not reported.</p>}</section>)}
   <section className="ep-detail-subsection"><h4>Quest chain</h4>{quest.chain.questLine&&<p>{quest.chain.questLine.name}{quest.chain.questLine.part!==null?` · Part ${quest.chain.questLine.part}`:''}{quest.chain.questLine.of!==null?` of ${quest.chain.questLine.of}`:''}</p>}{(['previous','next'] as const).map(field=><div key={field}><strong>{field==='previous'?'Earlier quests':'Following quests'}</strong>{quest.chain[field].length?<ul className="ep-detail-links">{quest.chain[field].map((q,index)=><li key={`${q.id}:${index}`}><button onClick={()=>onQuest(q.id,q.name)}>{q.name}</button><small>{q.relation||'Related quest'} · #{q.id} · {q.source}</small></li>)}</ul>:<p className="ep-explore-muted">No {field==='previous'?'earlier':'following'} link reported.</p>}</div>)}<small>Links may include alternatives; this list does not mean every earlier quest is required.</small></section>
   <a href={quest.sourceUrl} target="_blank" rel="noreferrer">Full quest source ↗</a>
  </>}
 </section>;
}
