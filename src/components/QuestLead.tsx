import {useEffect,useState} from 'react';
import {useTranslation} from '../lib/language';
import type {LocalText} from '../data/quest-preparation';
import {placeText} from './ItemSources';
import type {QuestFactsData} from './QuestFacts';
import {useClassName} from './QuestStory';
/** The quest in one or two plain sentences: who asks, what for, and where to take it. */
export function QuestLead({facts,heroClass}:{facts?:QuestFactsData;heroClass?:string}){
 const t=useTranslation(),name=useClassName()(heroClass),start=facts?.starts?.[0],end=facts?.ends?.[0];
 const goals=(facts?.objectives??[]).map(o=>(o.count?o.count+' ':'')+o.name),and=t(' and ',' ve ',' und ');
 const wanted=goals.length>1?goals.slice(0,-1).join(', ')+and+goals[goals.length-1]:goals[0];
 const at=(c:NonNullable<typeof start>)=>{const place=placeText(c.place);return c.name+(place?` (${place})`:'')};
 const same=start&&end&&start.name===end.name&&start.type===end.type&&(facts?.ends?.length??0)===1;
 const lines=[
  name&&t(`Only for ${name}s.`,`Yalnızca ${name} sınıfı için.`,`Nur für die Klasse ${name}.`),
  start?.name&&(start.type==='npc'?t(`You get this quest from ${at(start)}.`,`Bu görevi veren: ${at(start)}.`,`Diese Quest bekommst du bei ${at(start)}.`):start.type==='item'?t(`This quest starts from an item: ${at(start)}.`,`Bu görev bir eşyayla başlar: ${at(start)}.`,`Diese Quest beginnt mit einem Gegenstand: ${at(start)}.`):t(`This quest starts at ${at(start)}.`,`Bu görevin başladığı yer: ${at(start)}.`,`Diese Quest beginnt hier: ${at(start)}.`)),
  wanted&&t(`You need: ${wanted}.`,`Senden istenen: ${wanted}.`,`Du brauchst: ${wanted}.`),
  same?wanted?t('Then go back to the same place to hand it in.','Hepsi tamamlanınca aynı yere dönüp teslim edersin.','Danach gibst du sie am selben Ort ab.'):null:end?.name&&t(`You hand it in to ${at(end)}.`,`Teslim yeri: ${at(end)}.`,`Abgeben kannst du sie bei ${at(end)}.`),
 ].filter(Boolean);
 return lines.length?<p className="ep-quest-lead">{lines.join(' ')}</p>:null;
}
/** What the game's own quest text leaves out. */
export function QuestNotes({id}:{id:number}){
 const t=useTranslation(),[notes,setNotes]=useState<LocalText[]>([]);
 useEffect(()=>{let live=true;setNotes([]);import('../data/quest-notes').then(m=>{if(live)setNotes(m.questNotes(id))}).catch(()=>{/* An optional section. */});return()=>{live=false}},[id]);
 if(!notes.length)return null;
 return <section className="ep-record-section ep-quest-notes"><h2>{t('Good to know','Bilmen gerekenler','Gut zu wissen')}</h2>{notes.map((n,i)=><p key={i}>{t(n[1],n[0],n[2])}</p>)}</section>;
}
