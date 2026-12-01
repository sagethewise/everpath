import {zoneLevelLabel,zoneLevelNote,zoneLevelReference} from '../data/zone-levels';
import './zone-level-summary.css';

export function ZoneLevelSummary({name}:{name:string}) {
 return <div className="ep-zone-level-summary" aria-label={`${name} level guidance`}>
  <strong>{zoneLevelLabel(name)}</strong>
  <span>{zoneLevelNote(name)} <a href={zoneLevelReference.url} target="_blank" rel="noreferrer">Level source ↗</a></span>
 </div>;
}
