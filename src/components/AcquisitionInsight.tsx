import {safeProviderUrl} from '../lib/safe-url.mjs';
import {BadgeCheck,BookOpen,CircleHelp,ExternalLink,MapPin} from 'lucide-react';
import {findSources} from '../data/acquisition';

/** Provenance is independent of the existence of an item in the Blizzard catalog. */
export function AcquisitionInsight({entityType,id,sourceHint,heading='How to obtain'}:{entityType:'item'|'pet'|'mount';id:number|null;sourceHint?:string|null;heading?:string}){
 const records=entityType==='mount'||id===null?[]:findSources(entityType,id);
 return <section className="ep-explorer-evidence" aria-label="How to obtain and source evidence">
  <div className="ep-explorer-evidence__title"><BookOpen size={17}/><strong>{heading}</strong><span className="ep-explorer-evidence__count">{records.length?`${records.length} documented source${records.length===1?'':'s'}`:'Source not verified'}</span></div>
  {records.length?<div className="ep-explorer-evidence__list">{records.map(r=><div className="ep-explorer-evidence__entry" key={r.id}>
    <div><span className="ep-evidence-pill"><BadgeCheck size={13}/>{r.evidenceLevel==='forever-verified'?'Forever verified':r.evidenceLevel==='community-report'?'Community report':'Reference · check in game'}</span><strong>{r.method}</strong>{r.location?.zoneName&&<span><MapPin size={13}/>{r.location.zoneName}</span>}</div>
    <a href={safeProviderUrl(r.sourceUrl)} target="_blank" rel="noopener noreferrer">{r.sourceTitle}<ExternalLink size={13}/></a>
   </div>)}</div>:<p className="ep-explorer-evidence__empty"><CircleHelp size={16}/>{sourceHint?`API metadata: ${sourceHint}. Acquisition has not been independently verified for Forever.`:'No verified Forever acquisition route in the local catalog. A record existing in Blizzard data does not prove it can be obtained in game.'}</p>}
  <small>Evidence applies to acquisition only, not prices, drop rates, or current game availability. Classic-era references must be checked in Forever.</small>
 </section>
}
