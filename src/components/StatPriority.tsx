import {statPriority,type LocalText} from '../data/stat-priority';
import {useTranslation} from '../lib/language';
import './GuidePriority.css';
/** Ranked stats with reasons, then what to look for on each gear slot. */
export function StatPriority({guide}:{guide:keyof typeof statPriority}){
 const t=useTranslation(),local=(v:LocalText)=>t(v[1],v[0],v[2]),g=statPriority[guide];
 if(!g)return null;
 return <section className="ep-priority"><p>{local(g.summary)}</p>
  <ol>{g.ranks.map(r=><li key={r.stat[1]}><div><p className="ep-priority__name"><strong>{local(r.stat)}</strong>{r.target&&<span>{local(r.target)}</span>}</p><p>{local(r.why)}</p></div></li>)}</ol>
  <h3>{t('What to look for on each slot','Hangi parçada neye bakmalı','Worauf bei jedem Platz achten')}</h3>
  <dl className="ep-slots">{g.slots.map(s=><div key={s.slot[1]}><dt>{local(s.slot)}</dt><dd><strong>{local(s.want)}</strong><p>{local(s.why)}</p></dd></div>)}</dl>
  <p className="ep-priority__note">{local(g.caveat)}</p>
 </section>;
}
