import {useState} from 'react';
import {AlertTriangle,MapPin,UserRound} from 'lucide-react';
import {questPreparation,type LocalText} from '../data/quest-preparation';
import {dungeonPath,dungeonSlug} from '../lib/dungeon-path.mjs';
import {useLanguage,useTranslation} from '../lib/language';
import {mapBucket} from '../data/interior-maps';
import {MapPreview} from './InstanceMaps';
import '../instance-maps.css';
import './QuestPreparation.css';
/** Steps to finish before a dungeon quest, for the few quests that need them. */
export function QuestPreparation({questId,itemId,boss}:{questId?:number;itemId?:number;boss?:string}){
 const t=useTranslation(),{language}=useLanguage(),[noMap,setNoMap]=useState(false),local=(v:LocalText)=>t(v[1],v[0],v[2]);
 const guide=questPreparation.find(g=>questId!==undefined&&g.quests.includes(questId)||itemId!==undefined&&g.items.includes(itemId)||boss!==undefined&&g.bosses.includes(boss));
 if(!guide)return null;
 return <section className="ep-quest-prep"><h2>{local(guide.title)}</h2>
  <p className="ep-quest-prep__warning"><AlertTriangle size={18} aria-hidden="true"/><span>{local(guide.warning)}</span></p>
  <p>{local(guide.intro)}</p>
  <ol>{guide.steps.map(s=><li key={s.questId??s.place}><div><h3>{s.questId&&s.questId!==questId?<a href={'/quests/'+s.questId}>{local(s.title)}</a>:local(s.title)}</h3>
   {s.npcs&&<p className="ep-quest-prep__place"><UserRound size={16} aria-hidden="true"/><strong>{s.npcs.join(', ')}</strong></p>}
   <p className="ep-quest-prep__place"><MapPin size={16} aria-hidden="true"/><span>{dungeonSlug(s.place)?<a href={dungeonPath(s.place)}>{s.place}</a>:s.place}{s.zone&&<> · <a href={'/atlas?'+new URLSearchParams({mode:'npcs',zone:s.zone})}>{s.zone}</a></>}{s.coordinates&&' · '+s.coordinates.join(', ')}</span></p>
   <p>{local(s.text)}</p>{s.optional&&<p className="ep-quest-prep__optional"><strong>{t('Optional','İsteğe bağlı','Optional')}:</strong> {local(s.optional.text)} <a href={'/quests/'+s.optional.questId}>{s.optional.questName}</a></p>}{s.itemId&&s.itemId!==itemId&&<a href={'/items/'+s.itemId}>{s.itemName}</a>}</div></li>)}</ol>
  {guide.map&&!noMap&&<div className="ep-quest-prep__map"><MapPreview src={mapBucket+guide.map.file+'.webp'} alt={local(guide.map.title)} onError={()=>setNoMap(true)} locale={language}/><p>{local(guide.map.note)}</p></div>}
 </section>;
}
