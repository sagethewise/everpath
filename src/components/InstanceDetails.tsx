import {AtlasItemDetails} from './AtlasItemDetails';
import {useState} from 'react';
import type {AtlasEntry} from '../data/atlas';
import {useAtlasLookup} from '../lib/use-atlas-lookup';
import {ItemList,LookupState} from './AtlasDetailParts';
export function InstanceDetails({entry}:{entry:AtlasEntry}){
 const [open,setOpen]=useState(false);
 const lookup=useAtlasLookup<{instance:AtlasEntry}>('instances',open&&entry.entityId?{id:entry.entityId}:null),current=lookup.data?.instance??entry;
 return <section className="ep-atlas-detail-block" aria-label="Instance details"><h3>Dungeon / raid guide</h3><p>{entry.meta}</p><p>Region: {entry.zone||'Not reported'}</p>
  {!!current.bosses?.length&&<><h4>Bosses</h4><ul>{current.bosses.map((b,i)=><li key={`${b.id}:${i}`}>{b.name}</li>)}</ul></>}
  {entry.entityId&&!open&&<button onClick={()=>setOpen(true)}>Load bosses and notable loot</button>}<LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>
  {open&&lookup.data&&<><h4>Notable loot</h4>{current.loot?.length?<ItemList items={current.loot} renderName={i=><AtlasItemDetails id={i.id} name={i.name}/>}/>:<p>No notable loot was reported by this source.</p>}<small>This is a source shortlist; no drop rate is inferred.</small></>}
  <a href={entry.sourceUrl||'https://foreverdb.net/dungeons'} target="_blank" rel="noreferrer">Dungeon / raid source ↗</a>
 </section>;
}
