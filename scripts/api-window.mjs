import {createHmac} from 'node:crypto'
// Only a keyed, rotating digest leaves the server. Do not forward visitor headers.
export async function windowAllowed(ip,scope,env=process.env,send=fetch){
 const key=env.API_WINDOW_KEY, base=env.NEXT_PUBLIC_SUPABASE_URL, anon=env.NEXT_PUBLIC_SUPABASE_ANON_KEY
 if(!key) return true
 if(!base||!anon||!ip||ip==='unknown')return null
 const target=scope+'-'+env.VERCEL_ENV
 const client=createHmac('sha256',key).update(target+'|'+Math.floor(Date.now()/86400000)+'|'+ip).digest('hex')
 try{
  const url=new URL('/rest/v1/rpc/consume_request_window',base);if(url.protocol!=='https:'||url.username||url.password)return null;
  const response=await send(url,{
   method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(1500),
   headers:{apikey:anon,'content-type':'application/json'},
   body:JSON.stringify({p_scope:target,p_client:client,p_key:key})
  })
  if(!response.ok)return null
  const decision=await response.json()
  return typeof decision==='boolean'?decision:null
 }catch{return null}
}
