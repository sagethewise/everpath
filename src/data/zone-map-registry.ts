/** Existing, user-provided zone maps. Files live in public/maps/ (case-sensitive). */
export type ZoneArtwork = {name:string;file:string;kind:'zone'|'city'|'special'};
export const availableZoneMaps: ZoneArtwork[] = [
 {name:'Teldrassil',file:'teldrassil.webp',kind:'zone'},
 {name:'Ashenvale',file:'ashenvale.webp',kind:'zone'},
 {name:'The Barrens',file:'the-barrens.webp',kind:'zone'},
 {name:'Durotar',file:'durotar.webp',kind:'zone'},
 {name:'Azshara',file:'azshara.webp',kind:'zone'},
 {name:'Darkshore',file:'darkshore.webp',kind:'zone'},
 {name:'Desolace',file:'desolace.webp',kind:'zone'},
 {name:'Dustwallow Marsh',file:'dustwallow-marsh.webp',kind:'zone'},
 {name:'Felwood',file:'felwood.webp',kind:'zone'},
 {name:'Feralas',file:'feralas.webp',kind:'zone'},
 {name:'Moonglade',file:'moonglade.webp',kind:'zone'},
 {name:'Mulgore',file:'mulgore.webp',kind:'zone'},
 {name:'Silithus',file:'silithus.webp',kind:'zone'},
 {name:'Stonetalon Mountains',file:'stonetalon-mountains.webp',kind:'zone'},
 {name:'Tanaris',file:'tanaris.webp',kind:'zone'},
 {name:'Thousand Needles',file:'thousand-needles.webp',kind:'zone'},
 {name:"Un'Goro Crater",file:'ungoro-crater.webp',kind:'zone'},
 {name:'Winterspring',file:'winterspring.webp',kind:'zone'},
 {name:'Mount Hyjal',file:'mount-hyjal.webp',kind:'special'},
 {name:'Shen’Dralas',file:'shendralas.webp',kind:'special'},
 {name:'Darnassus',file:'darnassus.webp',kind:'city'},
 {name:'Orgrimmar',file:'orgrimmar.webp',kind:'city'},
 {name:'Thunder Bluff',file:'thunder-bluff.webp',kind:'city'},
];
const normalized=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]/g,'');
export function getZoneArtwork(name:string|null|undefined):ZoneArtwork|null {
 if(!name)return null;
 return availableZoneMaps.find(z=>normalized(z.name)===normalized(name))??null;
}
export function zoneArtworkUrl(z:ZoneArtwork){return `/maps/${z.file}`;}
