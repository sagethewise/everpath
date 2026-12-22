import {MapPin,Package,UserRound} from 'lucide-react';
import {useTranslation} from '../lib/language';
import type {NpcPlace} from '../lib/use-npc-places';
import {placeLink,placeText} from './ItemSources';
import {RecordCard,RecordCards} from './RecordCard';
import '../facts-card.css';
type Contact={id:number|null;type:string;name:string;place:NpcPlace};
export type QuestFactsData={starts?:Contact[];ends?:Contact[];objectives?:{name:string;count?:number;classic?:boolean}[]};
const same=(a:Contact,b:Contact)=>a.id===b.id&&a.type===b.type&&a.place.zone===b.place.zone&&a.place.instance===b.place.instance;
/** Who gives the quest, where it is handed in and what it asks for. */
export function QuestFacts({facts:{starts=[],ends=[],objectives=[]}}:{facts:QuestFactsData}){
 const t=useTranslation(),gives=t('Starts the quest','Görevi verir','Startet die Quest'),takes=t('Turn in here','Teslim yeri','Hier abgeben');
 // One card when the same person gives the quest and takes it back.
 const cards=[...starts.map(c=>({c,tags:ends.some(e=>same(c,e))?[gives,takes]:[gives]})),...ends.filter(e=>!starts.some(c=>same(c,e))).map(c=>({c,tags:[takes]}))];
 return <>
  {cards.length>0&&<section className="ep-record-section"><h2>{t('Start and turn-in','Başlangıç ve teslim','Beginn und Abgabe')}</h2><RecordCards>{cards.map(({c,tags},i)=><RecordCard key={i} href={c.type==='item'&&c.id?'/items/'+c.id:placeLink(c.place,c.type==='npc'?c.name:'')} icon={c.type==='npc'?<UserRound size={22}/>:c.type==='item'?<Package size={22}/>:<MapPin size={22}/>} name={c.name||t('Name not known yet','Adı henüz bilinmiyor','Name noch unbekannt')} meta={[placeText(c.place)]} tags={tags}/>)}</RecordCards></section>}
  {objectives.length>0&&<section className="ep-record-section"><h2>{t('Objectives','Hedefler','Ziele')}</h2><div className="ep-facts-card"><ul>{objectives.map((o,i)=><li key={i}>{o.name}{o.count?` ×${o.count}`:''}</li>)}</ul>{objectives.some(o=>o.classic)&&<ul className="is-soft"><li>{t('Counts come from Classic and may differ in Forever.','Sayılar Classic’ten alındı, Forever’da farklı olabilir.','Anzahlen stammen aus Classic und können in Forever abweichen.')}</li></ul>}</div></section>}
 </>;
}
