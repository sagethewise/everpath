import {range,items} from './atlas-fields.mjs';
/** Preserve the observed ForeverDB nodes -> zone.nodes relationship. Counts are never coordinates. */
const text=v=>typeof v==='string'?v.trim().slice(0,180):'';
const list=v=>Array.isArray(v)?v:[];
const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
const key=v=>text(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const name=v=>typeof v==='string'?text(v):text(v?.name??v?.zoneName??v?.n??v?.zone?.name??v?.zone??v?.nodeName??(typeof v?.node==='string'?v.node:v?.node?.name)??v?.herb?.name??v?.item?.name);
const skill=v=>number(v?.requiredSkill??v?.skillRequired??v?.minSkill??(typeof v?.skill==='object'?v?.skill?.required??v?.skill?.min:v?.skill));
const rows=v=>Array.isArray(v)?v:v&&typeof v==='object'?Object.entries(v).map(([name,count])=>({name,spawnPoints:typeof count==='number'?count:null,...(count&&typeof count==='object'?count:{})})):[];
export function normalizeGathering(raw,slug,selectedZone='',selectedMapId=null){
 const data=raw?.data??raw??{},meta=raw?.meta??{},definitions=new Map(),byItem=new Map(),byObject=new Map();
 const source=text(data.note)||'ForeverDB.net; Classic reference counts unless explicitly observed in Forever';
 function definition(node,type='nodes'){
  if(!node||typeof node!=='object')return null;
  const title=name(node);if(!title)return null;
  const id=number(node.itemId??node.item?.id??(['loot','fish','catches'].includes(type)?node.id:null)); // objectIds and node IDs are not item IDs
  const prior=definitions.get(key(title));
  const value=prior??{name:title,id:id&&Number.isSafeInteger(id)?id:null,itemName:name(node.item)||null,skill:skill(node),zones:[],source:text(node.source)||source,type,creatureId:type==='beasts'?number(node.creatureId??node.id):null,levels:range(node.levels??(typeof node.level==='number'?[node.level,node.level]:null)),products:items(node.loot??node.gives??node.materials??node.alsoGives),zoneDetails:[],zoneCounts:[],positions:[]};
  if(value.skill===null)value.skill=skill(node);
  definitions.set(key(title),value);if(value.id)byItem.set(value.id,value);for(const objectId of [...list(node.objectIds),node.objectId,node.gameObjectId])if(number(objectId)!==null)byObject.set(objectId,value);return value;
 }
 for(const type of ['nodes','herbs','veins','resources','fish','items'])for(const node of list(data[type]))definition(node,type);
 const zones=[];
 const contextualZone=typeof data.zone==='string'?{name:data.zone,nodes:data.nodes}:data.zone&&typeof data.zone==='object'?{...data.zone,nodes:data.zone.nodes??(!list(data.zones).length?data.nodes:undefined)}:null;
 const explicitZones=[...list(data.zones),...(contextualZone?[contextualZone]:[])];
 for(const zone of explicitZones){
  if(!zone||typeof zone!=='object')continue;
  const title=selectedMapId!==null&&number(zone.mapId??zone.uiMapId)===selectedMapId&&selectedZone?selectedZone:name(zone);if(!title)continue;
  const mapId=number(zone.mapId??zone.uiMapId),zoneSource=text(zone.source)||source;
  zones.push({name:title,zoneId:mapId,count:number(zone.spawnPoints??zone.spawnCount??zone.spawns??zone.count??zone.nodes),minSkill:skill(zone),maxSkill:number(zone.skill?.max),noEscapeSkill:number(zone.noEscapeSkill),observedSpots:number(zone.spotsSeenInForever),levels:range(zone.levels),loot:items(rows(zone.loot??zone.catches)),pools:rows(zone.pools).map(p=>({name:name(p),products:items(p?.loot??p?.gives??p?.catches)})).filter(p=>p.name),source:zoneSource,notes:'',best:false});
  for(const type of ['nodes','herbs','veins','resources','beasts','loot','fish','catches','pools'])for(const node of rows(zone[type])){
   if(node===null||node===undefined)continue;
   const nodeName=name(node);const itemId=number(node?.itemId??node?.item?.id),objectId=number(node?.objectId??node?.gameObjectId);
   let resource=definitions.get(key(nodeName))??(objectId?byObject.get(objectId):null)??(itemId?byItem.get(itemId):null);
   // A zone child can define a new resource; global definitions alone never imply zone membership.
   if(!resource)resource=definition(typeof node==='string'?{name:node}:node,type);
   if(!resource)continue;
   const detail={zone:title,levels:range(node?.levels??(typeof node?.level==='number'?[node.level,node.level]:null)),skill:skill(node),creatureId:type==='beasts'?number(node?.creatureId??node?.id):null,products:items(node?.loot??node?.gives??node?.materials??node?.alsoGives)};
   resource.zoneDetails.push(detail);
   if(!resource.zones.some(z=>key(z)===key(title)))resource.zones.push(title);
   // Individual positions are retained only with an explicit zone association and numeric coordinates.
   const positions=[...list(node?.positions),...list(node?.locations),...list(node?.spots)];
   if(typeof node?.x==='number'&&typeof node?.y==='number')positions.push(node);
   for(const p of positions){const x=p?.x,y=p?.y,pZone=name(p?.zone)||title;if(p?.instance||(mapId!=null&&number(p?.uiMapId??p?.mapId)!=null&&number(p?.uiMapId??p?.mapId)!==mapId))continue;if(typeof x==='number'&&typeof y==='number'&&Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=100&&y>=0&&y<=100&&key(pZone)===key(title))resource.positions.push({zone:title,x,y,source:text(p.source)||zoneSource,positionKind:p.kind==='search-area'?'search-area':'source-position'})}
   if(!resource.zoneCounts.some(z=>key(z.zone)===key(title)))resource.zoneCounts.push({zone:title,mapId,count:number(node.spawnPoints??node.spawns??node.count),source:text(node.source)||zoneSource,seenInForever:node.seenInForever===true,observedSpots:number(node.spotsSeenInForever)});
  }
 }
 // Retain explicit older node.zones/topZones relationships; do not infer any from query text.
 for(const type of ['nodes','herbs','veins','resources','fish','items'])for(const node of list(data[type])){
  if(!node||typeof node!=='object')continue;
  const resource=definitions.get(key(name(node)));if(!resource)continue;
  for(const z of [...list(node.zones),...list(node.topZones)]){const title=name(z);if(title&&!resource.zones.some(n=>key(n)===key(title)))resource.zones.push(title)}
 }
 if(!zones.length)for(const z of list(data.bestZones)){const title=name(z.zone??z);if(title)zones.push({name:title,zoneId:null,count:number(z.count),minSkill:null,maxSkill:null,source,notes:'',best:true})}
 const ranges=[...list(data.bestZones),...list(data.skillRanges)].filter(r=>r&&typeof r==='object').map(r=>({min:number(r.fromSkill??r.minSkill??r.min??r.from),max:number(r.toSkill??r.maxSkill??r.max??r.to),zones:list(r.zones??r.bestZones).map(z=>name(z?.zone??z)).filter(Boolean),notes:text(r.notes)})).filter(r=>r.min!==null||r.max!==null);
 const allResources=[...definitions.values()];const associated=allResources.filter(r=>!selectedZone||r.zones.some(z=>key(z)===key(selectedZone))).map(r=>{const d=r.zoneDetails?.find(d=>key(d.zone)===key(selectedZone));const profile=zones.find(z=>key(z.name)===key(selectedZone)),explicitSkill=d?.skill??r.skill,zoneSkill=slug==='fishing'&&explicitSkill===null?profile?.minSkill:null;return {...r,positions:selectedZone?r.positions.filter(p=>key(p.zone)===key(selectedZone)):r.positions,source:r.zoneCounts.find(z=>key(z.zone)===key(selectedZone))?.source??r.source,levels:d?.levels??r.levels,skill:explicitSkill??zoneSkill??null,skillScope:slug==='fishing'&&(zoneSkill!=null||r.type==='resources')?'zone':'resource',creatureId:d?.creatureId??r.creatureId,products:d?.products.length?d.products:r.products}});const diagnostic={returnedDefinitions:allResources.length,returnedZones:zones.length,matchedResources:associated.length,zoneFound:zones.some(z=>key(z.name)===key(selectedZone)),status:associated.length?'associated-resources':zones.some(z=>key(z.name)===key(selectedZone))?'zone-without-associated-resources':'zone-not-in-response'};
 return {profession:slug,build:text(meta.build),client:text(meta.client),fetchedAt:new Date().toISOString(),status:raw?.status??'live',attribution:'Data from ForeverDB.net',attributionUrl:'https://foreverdb.net',sourceUrl:typeof data.url==='string'&&data.url.startsWith('https://foreverdb.net/')?data.url:'https://foreverdb.net/developers',zones,resources:associated,diagnostic,ranges,fields:Object.keys(data),scope:{zone:selectedZone||null,relationship:'explicit-zone-membership'},note:source};
}
