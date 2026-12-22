import {useTranslation} from '../lib/language';
import {zoneLevelLabel,zoneLevelNote} from '../data/zone-levels';
import './zone-level-summary.css';

export function ZoneLevelSummary({name}:{name:string}) {
 const t=useTranslation();
 return <div className="ep-zone-level-summary" aria-label={t(`${name} level guidance`,`${name} seviye önerisi`,`${name}: Stufenempfehlung`)}>
  <strong>{zoneLevelLabel(name,t)}</strong>
  <span>{zoneLevelNote(name,t)} </span>
 </div>;
}
