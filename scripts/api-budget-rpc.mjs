// Server-only global work admission. Never send visitor identifiers.
export function createApiBudget({env=process.env,send=fetch}={}){
 let blockedUntil=0,unavailableUntil=0;
 return async()=>{
  const now=Date.now();
  if(now<blockedUntil)return false;
  if(now<unavailableUntil)return null;
  const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
  const scope=env.VERCEL_ENV;
  if(!base||!key||!['production','preview'].includes(scope))return null;
  try{
   const url=new URL('/rest/v1/rpc/everpath_consume_api_budget',base);
   if(url.protocol!=='https:'||url.username||url.password)return null;
   const r=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({p_scope:scope}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(1500)});
   if(!r.ok)throw Error('counter unavailable');
   const decision=await r.json();
   if(decision===true)return true;
   if(decision===false){blockedUntil=Date.now()+5000;return false}
   throw Error('invalid decision');
  }catch{unavailableUntil=Date.now()+5000;return null}
 };
}
