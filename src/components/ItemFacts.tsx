import {useTranslation} from '../lib/language';
import {professionLabel} from '../lib/atlas-labels';
import type {ItemFactsData} from '../lib/link-preview';
import '../facts-card.css';
/** Name, type and level already stand in the page title; these are the facts beyond them. */
export const hasItemFacts=(v:ItemFactsData)=>Boolean(v.damage||v.armor||v.stats||v.effects||v.binding||v.classes||v.skill||v.faction||v.sellPrice);
/** An item's stats, effects and requirements. Used on the item page and in the card over item links. */
export function ItemFacts({facts:v}:{facts:ItemFactsData}){
 const t=useTranslation(),perSecond=v.damage&&v.speed?((v.damage.min+v.damage.max)/2/v.speed).toFixed(1):null;
 const triggers:Record<string,string>={use:t('Use','Kullanım','Benutzen'),equip:t('Equip','Kuşanınca','Anlegen'),'chance on hit':t('Chance on hit','Vuruşta şansla','Trefferchance')};
 const bindings:Record<string,string>={'Binds when picked up':t('Binds when picked up','Alınınca karaktere bağlanır','Wird beim Aufheben gebunden'),'Binds when equipped':t('Binds when equipped','Kuşanılınca karaktere bağlanır','Wird beim Anlegen gebunden'),'Binds when used':t('Binds when used','Kullanılınca karaktere bağlanır','Wird bei Benutzung gebunden'),'Quest item':t('Quest item','Görev eşyası','Questgegenstand')};
 const coins=v.sellPrice?([[Math.floor(v.sellPrice/10000),'g'],[Math.floor(v.sellPrice/100)%100,'s'],[v.sellPrice%100,'c']] as const).filter(([n])=>n).map(([n,unit])=>n+unit).join(' '):null;
 const needs=[v.requiredLevel&&`${t('Requires level','Gereken seviye:','Benötigt Stufe')} ${v.requiredLevel}`,v.classes&&`${t('Classes:','Sınıflar:','Klassen:')} ${v.classes.join(', ')}`,
  v.skill&&`${professionLabel(v.skill.profession,t)}${v.skill.rank?' '+v.skill.rank:''}`,v.faction&&[v.faction.name,v.faction.standing].filter(Boolean).join(': '),v.binding&&(bindings[v.binding]??v.binding),v.unique&&t('Unique','Benzersiz','Einzigartig'),coins&&`${t('Sells for','Satış fiyatı:','Verkaufspreis:')} ${coins}`].filter(Boolean);
 return <>
  {(v.damage||v.armor)&&<ul>{v.damage&&<li>{v.damage.min}–{v.damage.max} {t('damage','hasar','Schaden')}{v.speed?` · ${t('Speed','Hız','Tempo')} ${v.speed}`:''}</li>}{perSecond&&<li>{t('Damage per second:','Saniyedeki hasar:','Schaden pro Sekunde:')} {perSecond}</li>}{v.armor&&<li>{v.armor} {t('armor','zırh','Rüstung')}</li>}</ul>}
  {v.stats&&<ul>{v.stats.map((s,i)=><li key={i}>{s.value>0?'+':''}{s.value} {s.name}</li>)}</ul>}
  {v.effects&&<ul className="is-effect">{v.effects.map((e,i)=>{const trigger=triggers[e.trigger?.toLowerCase()??''];return <li key={i}>{trigger?trigger+': ':''}{e.text}</li>})}</ul>}
  {(needs.length>0||v.unconfirmed)&&<ul className="is-soft">{needs.map(n=><li key={String(n)}>{n}</li>)}{v.unconfirmed&&<li>{t('Not confirmed in the game yet.','Oyunda henüz doğrulanmadı.','Im Spiel noch nicht bestätigt.')}</li>}</ul>}
 </>;
}
