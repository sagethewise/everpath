import {hasAtlasCoordinates,normalizeAtlas} from './atlas-model.mjs';
export function questContactPin(contact,zone,quest){
 if(!contact||contact.instance||!contact.coordinates||normalizeAtlas(contact.zone)!==normalizeAtlas(zone.name))return null;
 if(zone.mapId!=null&&contact.mapId!=null&&zone.mapId!==contact.mapId)return null;
 const entry={...quest,zone:zone.name,name:contact.name||quest.name,x:contact.coordinates.x,y:contact.coordinates.y,source:contact.source||quest.source};
 return hasAtlasCoordinates(entry,zone.name)?entry:null;
}
