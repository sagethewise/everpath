/** Short, regional Vercel cache. Neither API credentials nor raw auction snapshots are persisted. */
import {getCache} from '@vercel/functions';
export function productionCache(env=process.env){
 if(!env.VERCEL)return null;
 const cache=getCache({namespace:`everpath-fdb-v1:${env.VERCEL_PROJECT_ID||'everpath'}`});
 return {
  async get(key){try{return await cache.get(key)}catch{return undefined}},
  async set(key,value,ttl){try{await cache.set(key,value,{ttl,name:'everpath-provider-response'})}catch{/* Cache outages do not hide already-saved local data. */}}
 };
}
