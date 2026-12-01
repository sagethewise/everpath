import {AtlasItemDetails} from './AtlasItemDetails';
import {useState} from 'react';
import type {AtlasEntry} from '../data/atlas';
import type {VendorInventory} from '../data/atlas-details';
import {useAtlasLookup} from '../lib/use-atlas-lookup';
import {Copper,CostList,LookupState} from './AtlasDetailParts';
export function NpcInteraction({entry}:{entry:AtlasEntry}){
 const [open,setOpen]=useState(false),[offset,setOffset]=useState(0);
 const lookup=useAtlasLookup<VendorInventory>('vendor',open&&entry.isVendor&&entry.entityId?{id:entry.entityId,zone:entry.zone,offset}:null),inventory=lookup.data;
 return <section className="ep-atlas-detail-block" aria-label="NPC interaction"><h3>{entry.roles?.join(' · ')||entry.meta}</h3>{(inventory?.title||entry.title)&&<p>{inventory?.title||entry.title}</p>}
  <p>{entry.isVendor?'Vendor trading is documented.':entry.roles?.some(r=>/trainer/i.test(r))?'Profession training is reported.':entry.roles?.some(r=>/quest/i.test(r))?'Quest interaction is reported.':'Interaction type is not documented.'}</p>
  <small>{entry.hasGossip===true?'General conversation is explicitly reported.':entry.hasGossip===false?'The source reports no general conversation menu.':'General conversation / gossip is not reported by this feed.'}</small>
  {entry.isVendor&&entry.entityId&&<>{!open&&<button onClick={()=>setOpen(true)}>What does this vendor sell?</button>}<LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>
   {inventory&&<><h4>{inventory.hasInventory?`${inventory.inventoryCount} reported vendor items`:'The source did not expose an inventory list.'}</h4>{inventory.reputationFaction?.name&&<p>Reputation discounts: {inventory.reputationFaction.name}. Prices below are the reported base prices.</p>}
    <ul className="ep-detail-list ep-detail-inventory">{inventory.items.map((i,index)=><li key={`${i.id}:${index}`}><AtlasItemDetails key={i.id??index} id={i.id} name={i.name}/><span>Purchase: <Copper value={i.priceCopper}/>{i.stack!==null?` for ${i.stack}`:''}</span>{i.unitPriceCopper!==null&&<small>Per item: <Copper value={i.unitPriceCopper}/></small>}<CostList costs={i.costs}/>{(i.limited===true||i.stock!==null)&&<small>Limited stock{i.stock!==null?` · ${i.stock} reported`:''}</small>}<small>{i.seenInForever===true?'Observed in Forever':i.source}</small></li>)}</ul>
    {!inventory.items.length&&<p>No named items were returned on this page.</p>}
    <div className="ep-detail-pagination"><button disabled={offset===0} onClick={()=>setOffset(v=>Math.max(0,v-30))}>Previous items</button><span>{inventory.inventoryCount?`${offset+1}–${Math.min(offset+30,inventory.inventoryCount)} / ${inventory.inventoryCount}`:'0 items'}</span><button disabled={inventory.nextOffset===null} onClick={()=>setOffset(inventory.nextOffset!)}>More items</button></div>
    {inventory.partial&&<small>More inventory records are available in the full source.</small>}
    <a href={inventory.sourceUrl} target="_blank" rel="noreferrer">Full vendor record ↗</a>
   </>}
  </>}
 </section>;
}
