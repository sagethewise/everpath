import {safeProviderUrl} from '../lib/safe-url.mjs';
import {useState} from 'react';
import {useTranslation} from '../lib/language';
import type {AtlasEntry,AtlasZone} from '../data/atlas';
import type {ChangePage,FavorGuideData} from '../data/atlas-details';
import {useAtlasLookup} from '../lib/use-atlas-lookup';
import {CostList,ItemList,LookupState} from './AtlasDetailParts';
export function ReportedChanges({entry}:{entry:AtlasEntry}){
 const t=useTranslation();
 const [open,setOpen]=useState(false);
 const kind=entry.questId?'quest':entry.kind==='npc'?entry.training?.length?'trainer':entry.isVendor?'vendor':'npc':entry.kind==='resource'&&entry.entityId?'item':null;
 const entityId=entry.questId??entry.entityId;
 const lookup=useAtlasLookup<ChangePage>('world-updates',open&&kind&&entityId?{kind,id:entityId}:null),data=lookup.data;
 if(!kind||!entityId)return null;
 return <details className="ep-atlas-detail-block" onToggle={e=>{if(e.currentTarget.open)setOpen(true)}}><summary>{t('Reported changes','Bildirilen değişiklikler','Gemeldete Änderungen')}</summary><LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>{data&&<><p>{t(`Checked against the latest ${data.checkedCount} observations.`,`Son ${data.checkedCount} gözlemle karşılaştırıldı.`,`Mit den letzten ${data.checkedCount} Beobachtungen verglichen.`)}</p>{!data.supported?<p>{t('The source did not return a supported observation list.','Kaynak bu kayıt için gözlem listesi vermedi.','Die Quelle lieferte keine Beobachtungsliste.')}</p>:data.changes.length?<ul className="ep-detail-list">{data.changes.map((c,i)=><li key={i}><strong>{c.summary||c.field||c.name||t('Reported change','Bildirilen değişiklik','Gemeldete Änderung')}</strong>{(c.before||c.after)&&<span>{c.before||t('Not reported','Bildirilmedi','Nicht gemeldet')} → {c.after||t('Not reported','Bildirilmedi','Nicht gemeldet')}</span>}<small>{c.verified===true?t('Provider verified','Kaynak doğruladı','Von der Quelle bestätigt'):c.verified===false?t('Not confirmed by provider','Kaynak doğrulamadı','Von der Quelle nicht bestätigt'):t('Verification not reported','Doğrulama bilgisi yok','Keine Angabe zur Bestätigung')}{c.date?` · ${c.date}`:''}</small><small>{c.source}</small></li>)}</ul>:<p>{t('No matching observation in this recent sample. Older changes may exist.','Son gözlemlerde eşleşme yok. Daha eski değişiklikler olabilir.','Kein Treffer in den letzten Beobachtungen. Ältere Änderungen sind möglich.')}</p>}</>}</details>;
}
export function MerchantFavorGuide({zones,onVendor}:{zones:AtlasZone[];onVendor:(zone:string,name:string)=>void}){
 const t=useTranslation();
 const [open,setOpen]=useState(false),[count,setCount]=useState(8);
 const lookup=useAtlasLookup<FavorGuideData>('merchants-favor',open?{}:null),data=lookup.data;
 return <details className="ep-atlas-detail-block ep-detail-tool" onToggle={e=>{if(e.currentTarget.open)setOpen(true)}}><summary>Merchant's Favor · {t('gathering & crafting','toplama ve üretim','Sammeln und Herstellen')}</summary><LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>{data&&<><h4>{data.currency}</h4>{data.note&&<p>{data.note}</p>}{!data.supported&&<p>{t('The source did not provide crate or vendor details in a supported format. See the provider guide for the remaining information.','Kaynak sandık veya satıcı detayı vermedi. Kalan bilgiler kaynağın rehberinde.','Die Quelle lieferte keine Kisten- oder Händlerdetails. Weitere Angaben stehen im Leitfaden der Quelle.')}</p>}
  {!!data.crates.length&&<><h4>Waylaid crates</h4><ul className="ep-detail-list">{data.crates.slice(0,count).map((c,i)=><li key={`${c.id}:${i}`}><strong>{c.name||`Crate #${c.id}`}</strong><small>{c.requiredLevel!==null?t(`Requires level ${c.requiredLevel}`,`Gerekli seviye ${c.requiredLevel}`,`Benötigt Stufe ${c.requiredLevel}`):t('Level not reported','Seviye bildirilmedi','Stufe nicht gemeldet')}{c.favor!==null?` · ${c.favor} Favor`:''}</small>{!!c.bundles.length&&<ItemList items={c.bundles}/>}<small>{c.source}</small></li>)}</ul>{data.crates.length>count&&<button onClick={()=>setCount(v=>v+8)}>{t('Show more crates','Daha fazla sandık göster','Weitere Kisten anzeigen')}</button>}</>}
  {data.vendors.map((v,i)=><section key={i}><h4>{v.contact?.name||t('Reported vendor','Bildirilen satıcı','Gemeldeter Händler')}</h4>{v.contact?.zone&&<p>{v.contact.zone}</p>}{v.contact?.zone&&zones.some(z=>z.name===v.contact?.zone)&&<button onClick={()=>onVendor(v.contact!.zone,v.contact!.name)}>{t('Find this vendor in Atlas','Satıcıyı Atlas’ta bul','Händler im Atlas finden')}</button>}<ul className="ep-detail-list">{v.items.map((item,j)=><li key={`${item.id}:${j}`}><strong>{item.name||`Item #${item.id}`}</strong>{item.favor!==null&&<small>{item.favor} Favor</small>}{item.reputation&&<small>{t('Reputation:','İtibar:','Ruf:')} {item.reputation}</small>}<CostList costs={item.costs}/></li>)}</ul></section>)}
  <a href={safeProviderUrl(data.sourceUrl)} target="_blank" rel="noreferrer">{t('Favor guide at the source ↗','Kaynaktaki Favor rehberi ↗','Favor-Leitfaden der Quelle ↗')}</a>
 </>}</details>;
}
