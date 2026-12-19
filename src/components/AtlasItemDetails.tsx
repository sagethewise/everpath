import {useTranslation} from '../lib/language';
import {useState} from 'react';
import type {ItemDetailsData} from '../data/atlas-details';
import {useAtlasLookup} from '../lib/use-atlas-lookup';
import {Copper,ItemList,LookupState} from './AtlasDetailParts';
export function AtlasItemDetails({id,name}:{id:number|null;name:string}){
 const t=useTranslation();
 const [open,setOpen]=useState(false);
 const lookup=useAtlasLookup<ItemDetailsData>('item-details',open&&id?{id}:null),item=lookup.data;
 if(!id)return <strong>{name}</strong>;
 return <><button className="ep-detail-item-name" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{name||t(`Item #${id}`,`Eşya #${id}`,`Gegenstand #${id}`)}</button>{open&&<section className="ep-detail-item" aria-label={t(`${name||id} details`,`${name||id} detayları`,`Details: ${name||id}`)}><LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>{item&&<><strong>{item.name}</strong><p>{item.requiredLevel!==null?t(`Requires level ${item.requiredLevel}`,`Gerekli seviye ${item.requiredLevel}`,`Benötigte Stufe ${item.requiredLevel}`):t('Required level not reported','Gerekli seviye bildirilmedi','Benötigte Stufe nicht gemeldet')}{item.itemLevel!==null?t(` · Item level ${item.itemLevel}`,` · Eşya seviyesi ${item.itemLevel}`,` · Gegenstandsstufe ${item.itemLevel}`):''}</p>{item.binding&&<p>{item.binding}</p>}{item.description&&<p>{item.description}</p>}{item.stats.length>0&&<ul>{item.stats.map((s,i)=><li key={i}>{s.name}: {s.value}</li>)}</ul>}{item.sellPriceCopper!==null&&<p>{t('Vendor sell value:','Satıcıya satış değeri:','Händlerverkaufswert:')} <Copper value={item.sellPriceCopper}/></p>}<details><summary>{t('Disenchant materials','Büyü bozma malzemeleri','Entzauberungsmaterialien')}</summary>{item.disenchant.length?<><ItemList items={item.disenchant}/><small>{item.disenchantSource}</small></>:<p>{t('No disenchant results were reported for this item.','Bu eşya için büyü bozma sonucu bildirilmedi.','Für diesen Gegenstand wurden keine Entzauberungsergebnisse gemeldet.')}</p>}</details><a href={item.sourceUrl} target="_blank" rel="noreferrer">{t('Full item source ↗','Eşya kaynağının tamamı ↗','Vollständige Gegenstandsquelle ↗')}</a></>}</section>}</>;
}
