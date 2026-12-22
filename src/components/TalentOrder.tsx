import {stepLevels,talentOrderCaveat,talentOrders,type LocalText} from '../data/talent-order';
import {useTranslation} from '../lib/language';
import type {ReactNode} from 'react';
import './GuidePriority.css';
/** Which talent to take first, with the levels each step covers. The numbers match the ones on the trees below. */
export function TalentOrder({guide,iconOf,hrefOf}:{guide:string;iconOf:(talent:string)=>ReactNode;hrefOf:(talent:string)=>string|undefined}){
 const t=useTranslation(),local=(v:LocalText)=>t(v[1],v[0],v[2]),g=talentOrders[guide];
 if(!g)return null;
 return <section className="ep-priority ep-talents"><h2>{t('Talent order','Talent sırası','Talentreihenfolge')}</h2>
  <p>{t('Start at level 10 with number 1 and fill each talent before the next. The numbers are the same on the trees below.','10. seviyede 1 numaradan başla, her talent\'ı doldurup sıradakine geç. Aşağıdaki ağaçlarda da aynı numaraları görürsün.','Auf Stufe 10 mit Nummer 1 beginnen und jedes Talent füllen, bevor ihr weitergeht. Die Bäume unten tragen dieselben Nummern.')}</p>
  <ol className="ep-talents__steps">{stepLevels(g.steps).map((s,i)=>{const href=hrefOf(s.talent);return <li key={i}>{iconOf(s.talent)}<div><strong>{href?<a href={href}>{s.talent}</a>:s.talent}</strong><span>{t('Level','Seviye','Stufe')} {s.from===s.to?s.from:s.from+'–'+s.to} · {s.ranks} {s.ranks===1?t('point','puan','Punkt'):t('points','puan','Punkte')}</span></div></li>})}</ol>
  <h3>{t('Why in this order','Neden bu sıra','Warum diese Reihenfolge')}</h3>
  <dl className="ep-talents__why">{g.notes.map(n=><div key={n.talent}><dt>{n.talent}</dt><dd><p>{local(n.why)}</p></dd></div>)}</dl>
  <p className="ep-priority__note">{local(talentOrderCaveat)}</p>
 </section>;
}
