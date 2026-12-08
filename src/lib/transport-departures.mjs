const supports=(service,kind,side)=>(kind==='all'||kind==='air'&&['zeppelin','airship'].includes(service.kind)||service.kind===kind)&&(side==='all'||service.side===side||service.side==='both'||service.side==='unknown');
export function transportOrigins(services,{kind='ship',side='all'}={}){
 return [...new Map(services.filter(s=>supports(s,kind,side)&&s.availability!=='legacy-unconfirmed').flatMap(s=>s.stops).map(s=>[s.id,s])).values()].sort((a,b)=>a.name.localeCompare(b.name));
}
export function transportDepartures(services,{kind='ship',side='all',origin='',destination=''}={}){
 if(!origin)return [];const search=String(destination).trim().toLocaleLowerCase();
 return services.filter(s=>supports(s,kind,side)&&s.availability!=='legacy-unconfirmed').flatMap(s=>s.legs.filter(l=>origin==='all'||l.from===origin).map(leg=>{
  const stop=id=>s.stops.find(v=>v.id===id),from=stop(leg.from),next=stop(leg.to);if(!from||!next)return null;
  const sequence=[from,next],visited=new Set([from.id,next.id]);let current=next.id;
  // Follow recorded legs on the SAME service; never reverse an edge or add a transfer.
  while(true){const outgoing=s.legs.find(l=>l.from===current);if(!outgoing||visited.has(outgoing.to))break;const following=stop(outgoing.to);if(!following)break;sequence.push(following);visited.add(following.id);current=following.id;}
  return {id:`${s.id}:${from.id}`,serviceId:s.id,kind:s.kind,side:s.side,from,next,continuations:sequence.slice(2),sequence,boarding:s.boarding?.[from.id]??{landmark:'unconfirmed',evidence:'exact-pier-unconfirmed'},vehicleName:s.vehicleName,cyclic:s.cyclic};
 })).filter(r=>r&&(!search||r.sequence.slice(1).some(s=>`${s.name} ${s.zone}`.toLocaleLowerCase().includes(search)))).sort((a,b)=>a.from.name.localeCompare(b.from.name)||a.next.name.localeCompare(b.next.name));
}
