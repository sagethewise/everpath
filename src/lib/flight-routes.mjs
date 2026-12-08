/** A usable observed route needs an ordered chain matching both recorded endpoints. */
export function flightRouteLegs(route){
 const hops=route?.hops;
 return Array.isArray(hops)&&hops.length>=2&&hops[0]===route.from&&hops.at(-1)===route.to?hops.length-1:null;
}
