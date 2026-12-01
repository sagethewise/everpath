import {foreverFetch} from './forever-budget.mjs';
/** Exact item IDs only; catalog pet/mount IDs are never interpreted as item IDs. */
const nameOf=v=>typeof v==='string'?v.trim().slice(0,160):typeof v?.en_GB==='string'?v.en_GB.slice(0,160):typeof v?.en_US==='string'?v.en_US.slice(0,160):null;
const safeIcon=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
export function normalizeItemMetadata(raw,id,source){const v=raw?.data??raw;if(Number(v?.id)!==id)return null;const name=nameOf(v.name);if(!name)return null;return {id,name,iconUrl:safeIcon(v.iconUrl??v.icon),source}}
export function createItemMetadataResolver({getBlizzard,fetchImpl=foreverFetch,env=process.env,now=Date.now}={}){
 const cache=new Map(),pending=new Map();let fallbackTimes=[];
 async function resolve(id){
  if(!Number.isSafeInteger(id)||id<1)return null;const old=cache.get(id);if(old&&now()-old.at<(old.value?3600000:60000))return old.value;if(pending.has(id))return pending.get(id);
  const work=(async()=>{let value=null;
   try{value=normalizeItemMetadata(await getBlizzard(`/data/wow/item/${id}`),id,'Blizzard item API');if(value){try{const media=await getBlizzard(`/data/wow/media/item/${id}`);value.iconUrl=safeIcon(media?.assets?.find(a=>a.key==='icon')?.value)??value.iconUrl}catch{}}}catch{}
   fallbackTimes=fallbackTimes.filter(t=>now()-t<60000);
   // A shared rolling budget prevents missing Blizzard metadata from exhausting ForeverDB's free tier.
   if(!value&&env.FOREVERDB_API_KEY&&fallbackTimes.length<6){fallbackTimes.push(now());try{const r=await fetchImpl(new URL(`https://foreverdb.net/api/v1/items/${id}`),{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json','User-Agent':'Everpath/2.6 (local companion)'},signal:AbortSignal.timeout(5000)});if(r.ok)value=normalizeItemMetadata(await r.json(),id,'ForeverDB item API')}catch{}}
   if(cache.size>=1000)cache.delete(cache.keys().next().value);cache.set(id,{value,at:now()});return value;
  })();pending.set(id,work);try{return await work}finally{pending.delete(id)}
 }
 async function resolvePage(ids){const unique=[...new Set(ids)].slice(0,25),result=new Map();let next=0;await Promise.all(Array.from({length:Math.min(3,unique.length)},async()=>{while(next<unique.length){const id=unique[next++],v=await resolve(id);if(v)result.set(id,v)}}));return result}
 return {resolve,resolvePage};
}
