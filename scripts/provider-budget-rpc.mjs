// Server-only atomic admission. A missing or unavailable counter must fail closed.
export function createProviderBudget({env=process.env,send=fetch}={}){
 return async()=>{
  const base=env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL,key=env.SUPABASE_SERVICE_ROLE_KEY;
  if(!base||!key)return null;
  try{
   const url=new URL('/rest/v1/rpc/everpath_consume_provider_budget',base);
   if(url.protocol!=='https:'||url.username||url.password)return null;
   const response=await send(url,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:'{}',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(1500)});
   if(!response.ok)return null;
   const allowed=await response.json();return typeof allowed==='boolean'?allowed:null;
  }catch{return null}
 };
}
