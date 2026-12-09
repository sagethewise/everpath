import {useTranslation} from '../lib/language';
import {AtlasItemDetails} from './AtlasItemDetails';
import {useState} from 'react';
import type {AtlasEntry} from '../data/atlas';
import type {VendorInventory} from '../data/atlas-details';
import {useAtlasLookup} from '../lib/use-atlas-lookup';
import {Copper,CostList,LookupState} from './AtlasDetailParts';
export function NpcInteraction({entry,onRecipe,onMaterial}:{entry:AtlasEntry;onRecipe?:(id:number)=>void;onMaterial?:(id:number)=>void}){
 const t=useTranslation();
 const [open,setOpen]=useState(false),[offset,setOffset]=useState(0);const source='live',standing='4';
 const lookup=useAtlasLookup<VendorInventory>('vendor',open&&entry.isVendor&&entry.entityId?{id:entry.entityId,zone:entry.zone,offset,source,standing}:null),inventory=lookup.data;
 return <section className="ep-atlas-detail-block" aria-label={t("NPC interaction","NPC etkileşimi","NPC-Interaktion")}><h3>{entry.roles?.filter(r=>!/quest/i.test(r)).join(' · ')||entry.meta}</h3>{(inventory?.title||entry.title)&&<p>{inventory?.title||entry.title}</p>}
  <p>{entry.isVendor?t("Vendor trading is documented.","Satıcı ticareti belgelenmiş.","Händlerhandel ist dokumentiert."):entry.roles?.some(r=>/trainer/i.test(r))?t("Training is reported.","Eğitim bildirilmiş.","Ausbildung ist gemeldet."):t("Interaction type is not documented.","Etkileşim türü belgelenmemiş.","Interaktionstyp nicht dokumentiert.")}</p>
  {entry.isVendor&&entry.entityId&&<>{!open&&<button onClick={()=>setOpen(true)}>{t("What does this vendor sell?","Bu satıcı ne satıyor?","Was verkauft dieser Händler?")}</button>}<LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>
   {inventory&&<>{inventory.status==='observed-snapshot'&&<p className="ep-explore-data-note">{t('Saved observations across builds; stock and prices may have changed.','Build’ler boyunca kaydedilmiş gözlemler; stok ve fiyatlar değişmiş olabilir.','Gespeicherte Beobachtungen über mehrere Builds; Bestand und Preise können sich geändert haben.')}</p>}<h4>{inventory.hasInventory?t(`${inventory.inventoryCount} reported vendor items`,`${inventory.inventoryCount} bildirilen satıcı eşyası`,`${inventory.inventoryCount} gemeldete Händlergegenstände`):t("The source did not expose an inventory list.","Kaynak envanter listesi sunmadı.","Die Quelle stellt keine Inventarliste bereit.")}</h4>{inventory.reputationFaction?.name&&<small>{t('Reputation discounts may apply','İtibar indirimi uygulanabilir','Rufrabatte sind möglich')}: {inventory.reputationFaction.name}</small>}{inventory.status==='observed-snapshot'&&<small>{t('Prices use saved Neutral-standing observations.','Fiyatlar kayıtlı Neutral itibar gözlemleridir.','Preise basieren auf gespeicherten neutralen Rufbeobachtungen.')}</small>}
    <ul className="ep-detail-list ep-detail-inventory ep-ux2-vendor-grid">{inventory.items.map((i,index)=><li key={`${i.id}:${index}`}><AtlasItemDetails key={i.id??index} id={i.id} name={i.name} onRecipe={onRecipe} onMaterial={onMaterial}/><span>{t('Purchase:','Satın alma:','Kauf:')} <Copper value={i.priceCopper}/>{i.stack!==null?` for ${i.stack}`:''}</span>{i.unitPriceCopper!==null&&<small>{t('Per item:','Eşya başına:','Pro Gegenstand:')} <Copper value={i.unitPriceCopper}/></small>}<CostList costs={i.costs}/>{(i.limited===true||i.stock!==null)&&<small>{t('Limited stock','Sınırlı stok','Begrenzter Vorrat')}{i.stock!==null?` · ${i.stock} reported`:''}</small>}<small>{i.seenInForever===true?t("Observed in Forever","Forever'da gözlemlendi","In Forever beobachtet"):i.source}</small></li>)}</ul>
    {!inventory.items.length&&<p>{t("No named items were returned on this page.","Bu sayfada isimli eşya bulunamadı.","Auf dieser Seite wurden keine benannten Gegenstände gefunden.")}</p>}
    <div className="ep-detail-pagination"><button disabled={offset===0} onClick={()=>setOffset(v=>Math.max(0,v-30))}>{t("Previous items","Önceki eşyalar","Vorherige Gegenstände")}</button><span>{inventory.inventoryCount?`${offset+1}–${Math.min(offset+30,inventory.inventoryCount)} / ${inventory.inventoryCount}`:t("0 items","0 eşya","0 Gegenstände")}</span><button disabled={inventory.nextOffset===null} onClick={()=>setOffset(inventory.nextOffset!)}>{t("More items","Diğer eşyalar","Weitere Gegenstände")}</button></div>
    {inventory.partial&&<small>{t("Inventory coverage may be incomplete; historical stock can differ in game.","Envanter kapsamı eksik olabilir; geçmiş stok oyunda farklılaşabilir.","Die Inventarabdeckung kann unvollständig sein; historischer Bestand kann im Spiel abweichen.")}</small>}
    <a href={inventory.sourceUrl} target="_blank" rel="noreferrer">{t("Full vendor record ↗","Satıcı kaydının tamamı ↗","Vollständiger Händlereintrag ↗")}</a>
   </>}
  </>}
 </section>;
}
