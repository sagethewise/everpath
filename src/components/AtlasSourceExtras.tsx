import {safeProviderUrl} from '../lib/safe-url.mjs';
import {useState} from 'react';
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
 const [open,setOpen]=useState(false),[count,setCount]=useState(8);
 const lookup=useAtlasLookup<FavorGuideData>('merchants-favor',open?{}:null),data=lookup.data;
 return <details className="ep-atlas-detail-block ep-detail-tool" onToggle={e=>{if(e.currentTarget.open)setOpen(true)}}><summary>Merchant's Favor · gathering & crafting</summary><LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>{data&&<><h4>{data.currency}</h4>{data.note&&<p>{data.note}</p>}{!data.supported&&<p>The source did not provide crate or vendor details in a supported format. See the provider guide for the remaining information.</p>}
  {!!data.crates.length&&<><h4>Waylaid crates</h4><ul className="ep-detail-list">{data.crates.slice(0,count).map((c,i)=><li key={`${c.id}:${i}`}><strong>{c.name||`Crate #${c.id}`}</strong><small>{c.requiredLevel!==null?`Requires level ${c.requiredLevel}`:'Level not reported'}{c.favor!==null?` · ${c.favor} Favor`:''}</small>{!!c.bundles.length&&<ItemList items={c.bundles}/>}<small>{c.source}</small></li>)}</ul>{data.crates.length>count&&<button onClick={()=>setCount(v=>v+8)}>Show more crates</button>}</>}
  {data.vendors.map((v,i)=><section key={i}><h4>{v.contact?.name||'Reported vendor'}</h4>{v.contact?.zone&&<p>{v.contact.zone}</p>}{v.contact?.zone&&zones.some(z=>z.name===v.contact?.zone)&&<button onClick={()=>onVendor(v.contact!.zone,v.contact!.name)}>Find this vendor in Atlas</button>}<ul className="ep-detail-list">{v.items.map((item,j)=><li key={`${item.id}:${j}`}><strong>{item.name||`Item #${item.id}`}</strong>{item.favor!==null&&<small>{item.favor} Favor</small>}{item.reputation&&<small>Reputation: {item.reputation}</small>}<CostList costs={item.costs}/></li>)}</ul></section>)}
  <a href={safeProviderUrl(data.sourceUrl)} target="_blank" rel="noreferrer">Provider Favor guide ↗</a>
 </>}</details>;
}
