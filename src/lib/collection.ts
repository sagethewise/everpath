import {useSyncExternalStore} from 'react';
export type CollectionKind='pet'|'mount'|'recipe';
export type CollectionFlag='owned'|'wishlist';
const KEY='everpath:collections:v2';
type Groups={owned:number[];wishlist:number[]};
export type CollectionStore={pet:Groups;mount:Groups;recipe:Groups};
export function blankCollections():CollectionStore{return {pet:{owned:[],wishlist:[]},mount:{owned:[],wishlist:[]},recipe:{owned:[],wishlist:[]}};}
export function normalizeCollections(input:unknown):CollectionStore{
 const result=blankCollections();if(!input||typeof input!=='object')return result;
 const obj=input as Record<string,unknown>;
 for(const kind of ['pet','mount','recipe'] as const){
  const group=obj[kind];if(!group||typeof group!=='object')continue;
  const fields=group as Record<string,unknown>;
  for(const flag of ['owned','wishlist'] as const){
   const values=fields[flag];
   if(Array.isArray(values))result[kind][flag]=Array.from(new Set(values.filter((v):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0))).slice(0,10000);
  }
 }
 return result;
}
function read():CollectionStore{try{return normalizeCollections(JSON.parse(localStorage.getItem(KEY)||'null'));}catch{return blankCollections();}}
let store:CollectionStore|undefined;
const listeners=new Set<()=>void>();
const snapshot=()=>store??(store=read());
const serverSnapshot=()=>blankServerSnapshot;
const blankServerSnapshot=blankCollections();
const subscribe=(listener:()=>void)=>{
 listeners.add(listener);if(listeners.size===1&&typeof window!=='undefined')window.addEventListener('storage',handleStorage);
 return ()=>{listeners.delete(listener);if(listeners.size===0&&typeof window!=='undefined')window.removeEventListener('storage',handleStorage)};
};
function handleStorage(event:StorageEvent){if(event.key!==KEY&&event.key!==null)return;store=read();listeners.forEach(fn=>fn());}
function toggle(kind:CollectionKind,flag:CollectionFlag,id:number){
 if(!Number.isSafeInteger(id)||id<=0)return;
 const previous=snapshot(),group=previous[kind],exists=group[flag].includes(id);
 const nextGroup={...group,[flag]:exists?group[flag].filter(v=>v!==id):[...group[flag],id]};
 if(flag==='owned'&&!exists)nextGroup.wishlist=nextGroup.wishlist.filter(v=>v!==id);
 store={...previous,[kind]:nextGroup};
 try{localStorage.setItem(KEY,JSON.stringify(store));}catch{}
 listeners.forEach(fn=>fn());
}
export function useCollection(kind:CollectionKind){
 const data=useSyncExternalStore(subscribe,snapshot,serverSnapshot);
 return {has:(flag:CollectionFlag,id:number)=>data[kind][flag].includes(id),toggle:(flag:CollectionFlag,id:number)=>toggle(kind,flag,id),count:(flag:CollectionFlag)=>data[kind][flag].length};
}
