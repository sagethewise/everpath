import links from '../data/collection-item-links.json';
import petLocations from '../data/pet-location-reference.json';
import swift from '../data/mount-acquisition-reference.json';
export type CollectionKind='pet'|'mount';
export type CollectionEntity={id:number;name:string;source?:string|null;zone?:string|null;requirements?:string|null};
export type SourceContact={id?:number;vendorId?:number|null;name:string;zone:string;type?:string;priceCopper?:number|null;seenInForever?:boolean|null};
export type CollectionReference={itemId?:number;method?:string;evidence:string;sourceUrl:string;contacts:SourceContact[];requiredLevel?:number;binding?:string;questId?:number};
export function collectionReference(kind:CollectionKind,entity:CollectionEntity):CollectionReference|null{
 const found=links[kind==='pet'?'pets':'mounts'].find(r=>r.id===entity.id&&r.name===entity.name);
 if(found){const keys=(found as {contactKeys?:string[]}).contactKeys??[],contacts=links.contacts as Record<string,SourceContact>;return {...found,contacts:[...found.contacts,...keys.flatMap(key=>contacts[key]?[contacts[key]]:[])]};}
 if(kind==='mount'&&entity.name===swift.name)return {itemId:swift.id,method:'Vendor',evidence:'published-reference',sourceUrl:swift.sourceUrl,contacts:swift.sources,requiredLevel:swift.requiredLevel,binding:swift.binding};
 if(kind==='pet'){
  const saved=petLocations.locations.find(r=>r.petId===entity.id&&r.petName===entity.name);
  if(saved){const names=saved.contact.split(' / ');return {method:'Vendor',evidence:'community-reference',sourceUrl:petLocations.sourceUrl,contacts:names.map((name,i)=>({name,zone:saved.zones.length===names.length?saved.zones[i]:saved.zones[0]}))};}
 }
 return null;
}
export function collectionSummary(kind:CollectionKind,entity:CollectionEntity){const ref=collectionReference(kind,entity);return {method:ref?.method||entity.source||null,location:entity.zone||[...new Set(ref?.contacts.map(c=>c.zone)??[])].join(' / '),contact:ref?.contacts.map(c=>c.name).join(' / ')||''};}
