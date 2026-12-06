import {useTranslation} from '../lib/language';
import {AtlasItemDetails} from './AtlasItemDetails';
import {useState} from 'react';
import type {AtlasEntry} from '../data/atlas';
import {useAtlasLookup} from '../lib/use-atlas-lookup';
import {ItemList,LookupState} from './AtlasDetailParts';
export function InstanceDetails({entry}:{entry:AtlasEntry}){
 const t=useTranslation();
 const [open,setOpen]=useState(false);
 const lookup=useAtlasLookup<{instance:AtlasEntry}>('instances',open&&entry.entityId?{id:entry.entityId}:null),current=lookup.data?.instance??entry;
 return <section className="ep-atlas-detail-block" aria-label={t("Instance details","Zindan detayları","Instanzdetails")}><h3>{t("Dungeon / raid guide","Zindan / baskın rehberi","Dungeon- / Schlachtzugführer")}</h3><p>{entry.meta}</p><p>{t('Region:','Bölge:','Gebiet:')} {entry.zone||t("Not reported","Bildirilmedi","Nicht gemeldet")}</p>
  {!!current.bosses?.length&&<><h4>{t("Bosses","Bosslar","Bosse")}</h4><ul>{current.bosses.map((b,i)=><li key={`${b.id}:${i}`}>{b.name}</li>)}</ul></>}
  {entry.entityId&&!open&&<button onClick={()=>setOpen(true)}>{t("Load bosses and notable loot","Bossları ve önemli ganimetleri yükle","Bosse und besondere Beute laden")}</button>}<LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>
  {open&&lookup.data&&<><h4>{t("Notable loot","Önemli ganimetler","Besondere Beute")}</h4>{current.loot?.length?<ItemList items={current.loot} renderName={i=><AtlasItemDetails id={i.id} name={i.name}/>}/>:<p>{t("No notable loot was reported by this source.","Bu kaynak önemli ganimet bildirmedi.","Diese Quelle meldet keine besondere Beute.")}</p>}<small>{t("This is a source shortlist; no drop rate is inferred.","Bu, kaynağın kısa listesidir; düşme oranı tahmin edilmez.","Dies ist eine Auswahl der Quelle; keine Dropchance wird abgeleitet.")}</small></>}
  <a href={entry.sourceUrl||'https://foreverdb.net/dungeons'} target="_blank" rel="noreferrer">{t("Dungeon / raid source ↗","Zindan / baskın kaynağı ↗","Dungeon- / Schlachtzugquelle ↗")}</a>
 </section>;
}
