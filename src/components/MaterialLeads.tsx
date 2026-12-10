import {useState} from 'react';
import {useTranslation} from '../lib/language';
import {materialLeads} from '../lib/material-leads';
import {MapPin} from 'lucide-react';
export function MaterialLeads({id,name}:{id:number;name:string}){
 const t=useTranslation();const [open,setOpen]=useState(false);const leads=materialLeads(id);
 return <div className="ep-journey-material"><button type="button" className="ep-find-inline" onClick={()=>setOpen(!open)} aria-expanded={open}><MapPin size={14}/>{name} · {t('Where to find','Nereden bulunur','Bezugsorte')}</button>{open&&<div className="ep-journey-leads">{leads.length?leads.slice(0,12).map((l,i)=><div key={i}><strong>{l.zone} · {l.name}</strong><small>{l.profession}{l.skill!==null?' · Skill '+l.skill:''}{l.levels?.length?' · NPC lvl '+l.levels.join('–'):''} · {t('Reference, not verified spawn','Referans, doğrulanmış spawn değil','Referenz, kein bestätigter Spawn')}</small><a href={'#/atlas?mode=gathering&profession='+l.profession+'&zone='+encodeURIComponent(l.zone)}>{t('Open Atlas','Atlası aç','Atlas öffnen')} ↗</a> · <a href={l.source} target="_blank" rel="noreferrer">{t('Source','Kaynak','Quelle')}</a></div>):<p>{t('No saved gathering source for this material. Check the item database.','Bu malzeme için kayıtlı toplama kaynağı yok. Eşya veritabanını incele.','Keine gespeicherte Sammelquelle. Gegenstandsdatenbank prüfen.')}</p>}<a href={'https://foreverdb.net/item/'+id} target="_blank" rel="noreferrer">ForeverDB.net ↗</a></div>}</div>
}
