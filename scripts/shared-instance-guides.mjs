import {wingDefinition,scopeWingGuide} from './dungeon-wings.mjs';
/** Published, shared editorial references. No service-role key or arbitrary table access. */
export const guideKey=v=>String(v??'').toLowerCase().replace(/^the\s+/,'').replace(/[^a-z0-9]/g,'');
export function guideLookupKey(name){
 const k=guideKey(name);
 if(k.startsWith('scarletmonastery'))return 'scarletmonastery';
 if(k.startsWith('maraudon'))return 'maraudon';
 if(k==='thestockade'||k==='stockade'||k==='stormwindstockades')return 'stormwindstockade';
 if(k==='templeofatalhakkar'||k==='sunkentemple')return 'sunkentemple';
 return k;
}
export function createSharedGuideService({env=process.env,fetchImpl=fetch,now=Date.now}={}){
 const cache=new Map(),pending=new Map();
 return async function readGuide({name,wingSlug}={}){
  if(typeof name!=='string'||name.length>100||!guideLookupKey(name))throw Error('Invalid instance name');
  const wing=wingSlug===undefined?null:wingDefinition(wingSlug);if(wingSlug!==undefined&&(!wing||guideKey(name)!==guideKey(wing.name)))throw Error("Invalid wing selection");
  const key=wing?"wing:"+wing.slug:guideLookupKey(name),old=cache.get(key);
  if(old&&now()-old.at<300000)return old.data;
  if(pending.has(key))return pending.get(key);
  const work=(async()=>{
   const origin=env.NEXT_PUBLIC_SUPABASE_URL??env.SUPABASE_URL,credential=env.NEXT_PUBLIC_SUPABASE_ANON_KEY??env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
   if(!origin||!credential)return {status:'not-configured',guides:[]};
   try{
    const u=new URL('/rest/v1/forever_instance_guides',origin);if(u.protocol!=='https:')throw Error('Invalid database URL');
    u.searchParams.set('select','slug,name,kind,payload,source_commit,updated_at');
    if(wing)u.searchParams.set('slug','eq.'+wing.guideSlug);else u.searchParams.set('aliases','cs.{'+key+'}');u.searchParams.set('published','eq.true');u.searchParams.set('order','slug.asc');u.searchParams.set('limit','5');
    const headers={apikey:credential,Accept:'application/json'};if(credential.startsWith('eyJ'))headers.Authorization='Bearer '+credential;
    const response=await fetchImpl(u,{headers,redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error('Shared guide database HTTP '+response.status);
    const data=await response.json();if(!Array.isArray(data))throw Error('Invalid shared guide response');
    const guides=data.filter(v=>v&&typeof v.slug==='string'&&v.payload&&typeof v.payload==='object');
    const result=scopeWingGuide({status:guides.length?'published':'not-found',guides},wing);
    if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(key,{at:now(),data:result});return result;
   }catch(error){console.warn('Shared guide lookup unavailable',{status:Number(/HTTP (\d+)/.exec(String(error))?.[1])||null});return {status:'unavailable',guides:[]}}
  })();pending.set(key,work);try{return await work}finally{pending.delete(key)}
 };
}
