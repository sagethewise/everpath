const BASE='https://sabqnocmojsvqchufplj.supabase.co';
export function createInstanceCatalogueReader({env=process.env,fetchImpl=fetch,now=Date.now}={}){
 let cache=null;
 return async function read(){
  const key=env.NEXT_PUBLIC_SUPABASE_ANON_KEY??env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!key||(env.NEXT_PUBLIC_SUPABASE_URL??env.SUPABASE_URL??'').replace(/\/$/,'')!==BASE)return null;
  if(cache&&now()-cache.at<60000)return cache.rows;
  try{
   const url=new URL('/rest/v1/forever_instance_catalogue',BASE);url.searchParams.set('select','slug,payload');url.searchParams.set('game_scope','eq.forever');url.searchParams.set('order','slug.asc');
   const headers={apikey:key,Accept:'application/json'};if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
   const r=await fetchImpl(url,{headers,redirect:'error',signal:AbortSignal.timeout(5000)});if(!r.ok)return null;
   const data=await r.json();if(!Array.isArray(data)||!data.length||data.some(r=>!r.payload||r.slug!==r.payload.slug||r.payload.gameScope!=='forever'||!['dungeon','raid'].includes(r.payload.kind)||!r.payload.name))return null;
   const rows=data.map(r=>r.payload);cache={at:now(),rows};return rows;
  }catch{return null}
 }
}
