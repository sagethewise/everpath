import {useEffect,useState} from 'react';
import {npcPlace} from './npc-place.mjs';
export type NpcPlace={zone:string|null;instance:string|null;x:number|null;y:number|null};
export type WantedNpc={id:number;zone?:string};
/** Locations for records that came without one. Results appear as they arrive; a missing one is simply not shown. */
export function useNpcPlaces(wanted:WantedNpc[]){
 const [places,setPlaces]=useState<Record<number,NpcPlace>>({}),key=JSON.stringify(wanted.slice(0,12));
 useEffect(()=>{const rows=JSON.parse(key) as WantedNpc[];if(!rows.length)return;const ac=new AbortController();setPlaces({});
  for(const {id,zone} of rows)fetch('/__everpath/npc-catalogue-detail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id}),signal:ac.signal}).then(async r=>{if(!r.ok)throw Error('Archive unavailable');return r.json()}).then(r=>{const place=r.npc?.id===id?npcPlace(r.npc,zone):null;if(place&&!ac.signal.aborted)setPlaces(old=>({...old,[id]:place}))}).catch(()=>{});
  return()=>ac.abort();
 },[key]);
 return places;
}
