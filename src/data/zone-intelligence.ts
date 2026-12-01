/** Zone faction labels are editorial World of Warcraft Classic territory guidance.
 * Level estimates are sourced separately from ForeverDB's published zone-level guide.
 * The API's gathering skill requirements are NOT character-level ranges.
 * Faction-specific ranges below are only recorded for cases grounded in the user's
 * supplied ForeverDB screenshots; other zones fall back to shared estimates.
 */
export type ZoneSide='alliance'|'horde'|'contested'|'both'|'unknown';
export type ZoneIntel={side:ZoneSide;alliance?:[number,number];horde?:[number,number];note?:string};
export const factionZones:Record<string,ZoneIntel>={
  teldrassil:{side:'alliance',alliance:[4,10]},
  dunmorogh:{side:'alliance',alliance:[3,10],horde:[4,10]},
  elwynnforest:{side:'alliance'},darkshore:{side:'alliance'},westfall:{side:'alliance'},lochmodan:{side:'alliance'},redridgemountains:{side:'alliance'},duskwood:{side:'alliance'},
  durotar:{side:'horde'},mulgore:{side:'horde'},tirisfalglades:{side:'horde'},silverpineforest:{side:'horde'},
  thebarrens:{side:'horde',alliance:[13,21],horde:[13,22]},barrens:{side:'horde',alliance:[13,21],horde:[13,22]},
  ashenvale:{side:'contested',alliance:[20,29],horde:[22,27]},
  stonetalonmountains:{side:'contested'},hillsbradfoothills:{side:'contested'},wetlands:{side:'contested'},
  alteracmountains:{side:'contested'},arathihighlands:{side:'contested'},thehinterlands:{side:'contested'},hinterlands:{side:'contested'},
  stranglethornvale:{side:'contested'},feralas:{side:'contested'},desolace:{side:'contested'},thousandneedles:{side:'contested'},
  dustwallowmarsh:{side:'contested'},tanaris:{side:'contested'},felwood:{side:'contested'},winterspring:{side:'contested'},
  azshara:{side:'contested'},westernplaguelands:{side:'contested'},easternplaguelands:{side:'contested'},
  burningsteppes:{side:'contested'},searinggorge:{side:'contested'},badlands:{side:'contested'},swampofsorrows:{side:'contested'},
  blastedlands:{side:'contested'},silithus:{side:'contested'},ungorocrater:{side:'contested'},deadwindpass:{side:'contested'},
  moonglade:{side:'both'}
};
export function normalizedZone(name:string):string{return name.toLowerCase().replace(/[^a-z0-9]/g,'');}
export function zoneIntel(name:string):ZoneIntel{return factionZones[normalizedZone(name)]??{side:'unknown'};}
export function zoneFactionLevel(name:string,faction:'alliance'|'horde',fallback?:{min:number;max:number}):string{
 const entry=zoneIntel(name);const specific=entry[faction];
 return specific?`${specific[0]}–${specific[1]}`:fallback?`${fallback.min}–${fallback.max} (general estimate)`:'Unknown';
}
export function matchesZoneFilters(name:string,side:'all'|'alliance'|'horde'|'contested',playerLevel:number|null,range?:{min:number;max:number}):boolean{
 const intel=zoneIntel(name);
 const factionMatch=side==='all'||(side==='contested'&&intel.side==='contested')||(side==='alliance'&&(intel.side==='alliance'||intel.side==='both'||intel.side==='contested'))||(side==='horde'&&(intel.side==='horde'||intel.side==='both'||intel.side==='contested'));
 if(!factionMatch)return false;
 if(playerLevel===null)return true;
 const lvl=side==='alliance'?intel.alliance:side==='horde'?intel.horde:undefined;
 const min=lvl?.[0]??range?.min;const max=lvl?.[1]??range?.max;
 return min===undefined||max===undefined||playerLevel>=min&&playerLevel<=max;
}
