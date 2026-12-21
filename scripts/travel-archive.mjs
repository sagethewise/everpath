import {createQuestArchive} from './quest-archive.mjs';
import {travelData} from './world-data.mjs';

// Use the same server-only Supabase credentials as the canonical quest archive.
export function createTravelArchive({env=process.env,fetchImpl=fetch,ttlMs=300000,now=Date.now}={}){
 const archive=createQuestArchive({env,fetchImpl});
 let cached=null,pending=null;
 async function sources(){
  if(cached&&now()<cached.until)return cached.value;
  if(pending)return pending;
  pending=(async()=>{
   if(!archive.configured)return {sourceStatus:{openMap:'local-snapshot',egLink:'local-snapshot',supabase:'not-configured'}};
   const [open,eg]=await Promise.allSettled([archive.rpc('everpath_travel_openmap_read'),archive.rpc('everpath_travel_eg_link_read')]);
   const o=open.status==='fulfilled'?open.value:null,e=eg.status==='fulfilled'?eg.value:null;
   const arr=(v,k)=>Array.isArray(v?.[k])&&v[k].length>0;
   const openValid=o?.source&&arr(o,'flightIdentities')&&arr(o,'flightPaths')&&arr(o,'services')&&o.flightIdentities.every(n=>Number.isInteger(n?.id))&&o.flightPaths.every(r=>Number.isInteger(r?.from)&&Number.isInteger(r?.to));
   const egValid=e?.source&&arr(e,'masters')&&arr(e,'routes')&&arr(e,'portals')&&arr(e,'teleports')&&e.masters.every(m=>Number.isInteger(m?.node)&&Array.isArray(m.locations))&&e.routes.every(r=>Array.isArray(r?.hops)&&Array.isArray(r?.arrivals)&&r.costs&&r.seconds);
   const value={...(openValid?{departures:o}:{}),...(egValid?{flights:e,portals:e.portals,generatedAt:e.source.generatedAt,sourceUrl:e.source.url}:{}),sourceStatus:{openMap:openValid?'supabase-archive':'local-snapshot',egLink:egValid?'supabase-archive':'local-snapshot',supabase:openValid&&egValid?'available':openValid||egValid?'partial':'unavailable'}};
   cached={value,until:now()+(openValid&&egValid?ttlMs:Math.min(ttlMs,30000))};
   return value;
  })().finally(()=>{pending=null});
  return pending;
 }
 return {async read(query){const source=await sources();return {...travelData(query,source),sourceStatus:source.sourceStatus}}};
}
