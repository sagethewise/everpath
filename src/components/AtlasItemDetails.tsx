import {useState} from 'react';
import type {ItemDetailsData} from '../data/atlas-details';
import {useAtlasLookup} from '../lib/use-atlas-lookup';
import {Copper,ItemList,LookupState} from './AtlasDetailParts';
export function AtlasItemDetails({id,name}:{id:number|null;name:string}){
 const [open,setOpen]=useState(false);
 const lookup=useAtlasLookup<ItemDetailsData>('item-details',open&&id?{id}:null),item=lookup.data;
 if(!id)return <strong>{name}</strong>;
 return <><button className="ep-detail-item-name" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{name||`Item #${id}`}</button>{open&&<section className="ep-detail-item" aria-label={`${name||`Item #${id}`} details`}><LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>{item&&<><strong>{item.name}</strong><p>{item.requiredLevel!==null?`Requires level ${item.requiredLevel}`:'Required level not reported'}{item.itemLevel!==null?` · Item level ${item.itemLevel}`:''}</p>{item.binding&&<p>{item.binding}</p>}{item.description&&<p>{item.description}</p>}{item.stats.length>0&&<ul>{item.stats.map((s,i)=><li key={i}>{s.name}: {s.value}</li>)}</ul>}{item.sellPriceCopper!==null&&<p>Vendor sell value: <Copper value={item.sellPriceCopper}/></p>}<details><summary>Disenchant materials</summary>{item.disenchant.length?<><ItemList items={item.disenchant}/><small>{item.disenchantSource}</small></>:<p>No disenchant results were reported for this item.</p>}</details><a href={item.sourceUrl} target="_blank" rel="noreferrer">Full item source ↗</a></>}</section>}</>;
}
