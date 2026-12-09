import {useState} from 'react';
import {useTranslation} from '../lib/language';
import {normalizeAtlas} from '../lib/atlas-model.mjs';
import type {AtlasEntry,AtlasZone} from '../data/atlas';
import type {ChangePage,FavorGuideData} from '../data/atlas-details';
import {useAtlasLookup} from '../lib/use-atlas-lookup';
import {CostList,ItemList,LookupState} from './AtlasDetailParts';
export function ReportedChanges({entry}:{entry:AtlasEntry}){
 const [open,setOpen]=useState(false);
 const kind=entry.questId?'quest':entry.kind==='npc'?entry.training?.length?'trainer':entry.isVendor?'vendor':'npc':entry.kind==='resource'&&entry.entityId?'item':null;
 const entityId=entry.questId??entry.entityId;
 const lookup=useAtlasLookup<ChangePage>('world-updates',open&&kind&&entityId?{kind,id:entityId}:null),data=lookup.data;
 if(!kind||!entityId)return null;
 return <details className="ep-atlas-detail-block" onToggle={e=>{if(e.currentTarget.open)setOpen(true)}}><summary>Reported changes for this {kind}</summary><LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>{data&&<><p>Matched against the latest {data.checkedCount} returned {kind} observations{data.partial?' · recent results only':''}.</p>{!data.supported?<p>The source did not return a supported observation list.</p>:data.changes.length?<ul className="ep-detail-list">{data.changes.map((c,i)=><li key={i}><strong>{c.summary||c.field||c.name||'Reported change'}</strong>{(c.before||c.after)&&<span>{c.before||'Not reported'} → {c.after||'Not reported'}</span>}<small>{c.verified===true?'Provider verified':c.verified===false?'Not confirmed by provider':'Verification not reported'}{c.date?` · ${c.date}`:''}</small><small>{c.source}</small></li>)}</ul>:<p>No matching observation in this recent sample. Older changes may exist.</p>}</>}</details>;
}
export function MerchantFavorGuide({zones,onVendor}:{zones:AtlasZone[];onVendor:(zone:string,name:string)=>void}){
 const t=useTranslation(),[open,setOpen]=useState(false),[tab,setTab]=useState<'crates'|'vendors'>('crates'),[query,setQuery]=useState(''),[count,setCount]=useState(8);
 const lookup=useAtlasLookup<FavorGuideData>('merchants-favor',open?{}:null),data=lookup.data;
 const q=query.toLowerCase().trim(),crates=(data?.crates??[]).filter(c=>[c.name,...c.bundles.map(i=>i.name)].join(' ').toLowerCase().includes(q)),vendors=(data?.vendors??[]).filter(v=>[v.contact?.name,v.contact?.zone,...v.items.map(i=>i.name)].join(' ').toLowerCase().includes(q));
 return <details className="ep-atlas-detail-block ep-ux2-favor" onToggle={e=>{if(e.currentTarget.open)setOpen(true)}}>
 <summary>{t("Merchant's Favor · gathering & crafting","Merchant's Favor · toplama ve üretim","Merchant's Favor · Sammeln und Handwerk")}</summary>
 <LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>
 {data&&<><div className="ep-ux2-favor-heading"><strong>{data.currency}</strong>{data.note&&<p>{data.note}</p>}</div>
 {!data.supported&&<p>{t('Some details are unavailable in the current source response.','Bazı detaylar mevcut kaynak yanıtında bulunmuyor.','Einige Details fehlen in der aktuellen Quellantwort.')}</p>}
 <div className="ep-ux2-favor-tabs" role="group" aria-label={t('Favor guide sections','Favor rehberi bölümleri','Favor-Leitfadenbereiche')}><button aria-pressed={tab==='crates'} onClick={()=>{setTab('crates');setQuery('');setCount(8)}}>{t('Waylaid crates','Waylaid sandıkları','Waylaid-Kisten')} · {data.crates.length}</button><button aria-pressed={tab==='vendors'} onClick={()=>{setTab('vendors');setQuery('');setCount(8)}}>{t('Vendors & rewards','Satıcılar ve ödüller','Händler und Belohnungen')} · {data.vendors.length}</button></div>
 <label className="ep-atlas-field">{t('Search','Ara','Suche')}<input type="search" value={query} onChange={e=>{setQuery(e.target.value);setCount(8)}} placeholder={tab==='crates'?t('Crate or material','Sandık veya malzeme','Kiste oder Material'):t('Vendor, zone or item','Satıcı, bölge veya eşya','Händler, Gebiet oder Gegenstand')}/></label>
 {tab==='crates'?<><div className="ep-ux2-favor-grid">{crates.slice(0,count).map((c,i)=><article key={`${c.id}:${i}`}><strong>{c.name||`Crate #${c.id}`}</strong><div className="ep-detail-chips">{c.requiredLevel!==null&&<span>{t('Level','Seviye','Stufe')} {c.requiredLevel}</span>}{c.favor!==null&&<span>+{c.favor} Favor</span>}</div>{c.bundles.length>0&&<details><summary>{t('Required materials','Gerekli malzemeler','Benötigte Materialien')} · {c.bundles.length}</summary><ItemList items={c.bundles}/></details>}<small>{c.source}</small></article>)}</div>{!crates.length&&<p>{t('No matching crates','Eşleşen sandık yok','Keine passenden Kisten')}</p>}{crates.length>count&&<button onClick={()=>setCount(v=>v+8)}>{t('Show more crates','Daha fazla sandık','Weitere Kisten')} · {count} / {crates.length}</button>}</>:<div className="ep-ux2-favor-vendors">{vendors.map((v,i)=>{const target=zones.find(z=>normalizeAtlas(z.name)===normalizeAtlas(v.contact?.zone));return <details key={`${v.contact?.id}:${i}`}><summary>{v.contact?.name||t('Reported vendor','Bildirilen satıcı','Gemeldeter Händler')} · {v.items.length}</summary><p>{v.contact?.zone}</p>{target&&v.contact?.name&&<button onClick={()=>onVendor(target.name,v.contact!.name)}>{t('Find vendor on map','Satıcıyı haritada bul','Händler auf der Karte finden')}</button>}<div className="ep-ux2-favor-grid">{v.items.filter(item=>!q||[item.name,v.contact?.name,v.contact?.zone].join(' ').toLowerCase().includes(q)).map((item,j)=><article key={`${item.id}:${j}`}><strong>{item.name||`Item #${item.id}`}</strong>{item.favor!==null&&<span>{item.favor} Favor</span>}{item.reputation&&<small>{t('Reputation','İtibar','Ruf')}: {item.reputation}</small>}<CostList costs={item.costs}/></article>)}</div></details>})}{!vendors.length&&<p>{t('No matching vendors','Eşleşen satıcı yok','Keine passenden Händler')}</p>}</div>}
 <a href={data.sourceUrl} target="_blank" rel="noreferrer">Data from ForeverDB.net ↗</a>
 </>}
 </details>;
}
