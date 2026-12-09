import {useTranslation} from '../lib/language';
import {AtlasItemDetails} from './AtlasItemDetails';
import {useState} from 'react';
import {MapPin} from 'lucide-react';
import type {AtlasEntry} from '../data/atlas';
import {useAtlasLookup} from '../lib/use-atlas-lookup';
import {ItemList,LookupState} from './AtlasDetailParts';
export function InstanceDetails({entry,onEntrance}:{entry:AtlasEntry;onEntrance?:(place:Pick<AtlasEntry,'zone'|'x'|'y'|'source'>)=>void}){
 const t=useTranslation();
 const [open,setOpen]=useState(true);
 const lookup=useAtlasLookup<{instance:AtlasEntry&{coordinates?:{x:number;y:number}|null}}>('instances',open&&entry.entityId?{id:entry.entityId}:null),current=lookup.data?.instance??entry;
 return <section className="ep-atlas-detail-block" aria-label={t("Instance details","Zindan detayları","Instanzdetails")}><h3>{t("Dungeon / raid guide","Zindan / baskın rehberi","Dungeon- / Schlachtzugführer")}</h3><p>{entry.meta}</p>{entry.availability==='client-reference'&&<p className="ep-explore-data-note">{t("Client reference only. Availability in Forever is unconfirmed.","Yalnızca istemci referansı. Forever’da erişilebilirliği doğrulanmadı.","Nur Client-Referenz. Verfügbarkeit in Forever unbestätigt.")}</p>}{entry.availability==='announced'&&<p>{t("Announced for December 9, 2026, 23:00 UTC.","9 Aralık 2026, 23:00 UTC için duyuruldu.","Für den 9. Dezember 2026, 23:00 UTC angekündigt.")}</p>}<p>{t('Region:','Bölge:','Gebiet:')} {entry.zone||t("Not reported","Bildirilmedi","Nicht gemeldet")}</p>
  {lookup.data?.instance.coordinates&&lookup.data.instance.zone&&onEntrance&&<button onClick={()=>onEntrance({zone:lookup.data!.instance.zone,x:lookup.data!.instance.coordinates!.x,y:lookup.data!.instance.coordinates!.y,source:lookup.data!.instance.source})}><MapPin size={14}/> {t('Show entrance on map','Girişi haritada göster','Eingang auf Karte anzeigen')}</button>}
  {!!current.bosses?.length&&<><h4>{t("Bosses","Bosslar","Bosse")}</h4><ul>{current.bosses.map((b,i)=><li key={`${b.id}:${i}`}>{b.name}</li>)}</ul></>}
  {entry.entityId&&!open&&<button onClick={()=>setOpen(true)}>{t("Load bosses and notable loot","Bossları ve önemli ganimetleri yükle","Bosse und besondere Beute laden")}</button>}<LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>
  {open&&lookup.data&&<><h4>{t("Notable loot","Önemli ganimetler","Besondere Beute")}</h4>{current.loot?.length?<ItemList items={current.loot} renderName={i=><AtlasItemDetails id={i.id} name={i.name}/>}/>:<p>{t("No notable loot was reported by this source.","Bu kaynak önemli ganimet bildirmedi.","Diese Quelle meldet keine besondere Beute.")}</p>}<small>{t("This is a source shortlist; no drop rate is inferred.","Bu, kaynağın kısa listesidir; düşme oranı tahmin edilmez.","Dies ist eine Auswahl der Quelle; keine Dropchance wird abgeleitet.")}</small></>}
  <a href={entry.sourceUrl||'https://foreverdb.net/dungeons'} target="_blank" rel="noreferrer">{t("Dungeon / raid source ↗","Zindan / baskın kaynağı ↗","Dungeon- / Schlachtzugquelle ↗")}</a>
 </section>;
}
