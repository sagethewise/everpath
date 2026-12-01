import {useEffect,useState} from 'react';
export function useAtlasLookup<T>(path:string,body:Record<string,unknown>|null){
 const request=body?JSON.stringify(body):'',key=path+request;
 const [attempt,setAttempt]=useState(0),[state,setState]=useState<{key:string;data:T|null;error:string;loading:boolean}>({key:'',data:null,error:'',loading:false});
 useEffect(()=>{
  if(!request)return;
  const controller=new AbortController();setState({key,data:null,error:'',loading:true});
  fetch(`/__everpath/${path}`,{method:'POST',headers:{'Content-Type':'application/json'},body:request,signal:controller.signal})
   .then(async r=>{const value=await r.json();if(!r.ok)throw Error(value.error||'Lookup unavailable');return value as T})
   .then(data=>{if(!controller.signal.aborted)setState({key,data,error:'',loading:false})})
   .catch(e=>{if(controller.signal.aborted)return;const message=String(e.message);setState({key,data:null,error:/FOREVERDB_API_KEY|not configured/i.test(message)?'Live details are not connected yet. Saved references remain available.':/429|402|budget|limit/i.test(message)?'The source request limit was reached. Please retry later.':'These details could not be loaded. Your current map remains available.',loading:false})});
  return()=>controller.abort();
 },[path,request,key,attempt]);
 return {data:request&&state.key===key?state.data:null,error:request&&state.key===key?state.error:'',loading:Boolean(request&&(state.key!==key||state.loading)),retry:()=>setAttempt(v=>v+1)};
}
