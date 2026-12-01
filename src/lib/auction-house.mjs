/** Faction access places are references, never an inferred market-ID/city mapping. */
export function houseAccess(house){
 const name=String(house?.name??'');
 if(/alliance/i.test(name))return {network:'Alliance market',places:['Stormwind City','Ironforge','Darnassus']};
 if(/horde/i.test(name))return {network:'Horde market',places:['Orgrimmar','Undercity','Thunder Bluff']};
 if(/blackwater|neutral/i.test(name))return {network:'Blackwater / neutral market',places:['Booty Bay','Gadgetzan','Everlook']};
 return {network:name||'Auction market',places:[]};
}
export function houseLabel(house){return `${house?.city?`${house.city} · `:''}${houseAccess(house).network} · #${house.id}`;}
