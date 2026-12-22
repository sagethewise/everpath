import {AlertTriangle,MapPin} from 'lucide-react';
import {questPreparation,type LocalText} from '../data/quest-preparation';
import {useTranslation} from '../lib/language';
import './QuestPreparation.css';
/** Steps to finish before a dungeon quest, for the few quests that need them. */
export function QuestPreparation({questId,itemId,boss}:{questId?:number;itemId?:number;boss?:string}){
 const t=useTranslation(),local=(v:LocalText)=>t(v[1],v[0],v[2]);
 const guide=questPreparation.find(g=>questId!==undefined&&g.quests.includes(questId)||itemId!==undefined&&g.items.includes(itemId)||boss!==undefined&&g.bosses.includes(boss));
 if(!guide)return null;
 return <section className="ep-quest-prep"><h2>{local(guide.title)}</h2><p>{local(guide.intro)}</p>
  <ol>{guide.steps.map(s=><li key={s.place}><div><h3>{local(s.title)}</h3>
   <p className="ep-quest-prep__place"><MapPin size={16} aria-hidden="true"/><span>{s.place}{s.zone&&<> · <a href={'/atlas?'+new URLSearchParams({mode:'npcs',zone:s.zone})}>{s.zone}</a></>}{s.coordinates&&' · '+s.coordinates.join(', ')}</span></p>
   <p>{local(s.text)}</p>{s.itemId&&s.itemId!==itemId&&<a href={'/items/'+s.itemId}>{s.itemName}</a>}</div></li>)}</ol>
  <p className="ep-quest-prep__warning"><AlertTriangle size={18} aria-hidden="true"/><span>{local(guide.warning)}</span></p>
  <p className="ep-quest-prep__sources">{t('Sources','Kaynaklar','Quellen')}: {guide.sources.map(([name,url],i)=><span key={url}>{i>0&&', '}<a href={url} target="_blank" rel="noreferrer">{name}</a></span>)}</p>
 </section>;
}
