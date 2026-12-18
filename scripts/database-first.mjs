// Shared database-first adapter. Only a reviewed, complete response may bypass the fallback.
export function createDatabaseFirstService({read,fallback,merge=(saved,live)=>({...live,databaseEvidence:saved}),recover,validate=()=>{},now=Date.now,ttl=60000}){
 const cache=new Map(),pending=new Map();
 return async input=>{
  validate(input);
  const key=JSON.stringify(Object.fromEntries(Object.entries(input).sort(([a],[b])=>a.localeCompare(b))));
  let saved=cache.get(key);
  if(!saved||saved.until<=now()){
   if(!pending.has(key)){
    if(pending.size>=32)return fallback(input);
    const work=Promise.resolve().then(()=>read(input)).catch(()=>null).then(value=>{
     if(value&&typeof value==='object'&&value.status==='available'){
      if(cache.size>=128)cache.delete(cache.keys().next().value);
      cache.set(key,{value,until:now()+ttl});
     }
     return value;
    }).finally(()=>pending.delete(key));
    pending.set(key,work);
   }
   saved={value:await pending.get(key)};
  }
  const value=saved.value;
  if(value?.status==='available'&&value.complete===true&&value.reviewed===true&&value.response)return structuredClone(value.response);
  let live;
  try{live=await fallback(input)}catch(error){if(recover&&value?.status==='available')return recover(value,error,input);throw error}
  return value?.status==='available'?merge(value,live):live;
 };
}
