// One cache per server instance. Never persist player, auction or session data.
const routes = new Set(['vendor','quest-detail','item-details','trainer-details','profession-skills','foreverdb-recipe','instances','travel','zone-quests','zone-npcs','gathering'])
export function catalogCache(now=Date.now) {
  const pending=new Map(), saved=new Map()
  let bytes=0
  return async (route,body,handler,observe=()=>{})=>{
    if(!routes.has(route)) {observe('BYPASS');return handler(body)}
    const key=route+':'+JSON.stringify(Object.fromEntries(Object.entries(body).sort(([a],[b])=>a<b?-1:a>b?1:0)))
    const previous=saved.get(key)
    if(previous && previous.until>now()){observe('HIT');return JSON.parse(previous.value)}
    if(previous){saved.delete(key);bytes-=previous.size}
    if(pending.has(key)){observe('COALESCED');return structuredClone(await pending.get(key))}
    if(pending.size>=64)throw Error('Request limit reached')
    observe('MISS')
    const run=Promise.resolve().then(()=>handler(body)).then(result=>{
      if(!result||typeof result!=='object'||result.error||result.ok===false||result.partial||result.warning||result.warnings?.length||result.status==='unavailable')return result
      // Archive and addon evidence may be older than this cache window; never promote it to a fresh catalog hit.
      if(result.archiveFreshness||result.archivePages?.length||result.archive?.partial||result.databaseEvidence||result.sourceStatus?.foreverdb&&result.sourceStatus.foreverdb!=='available'||/archive|addon-only|limited|unavailable|partial/i.test(result.status??''))return result
      const values=Object.values(result)
      if(!values.some(v=>Array.isArray(v)&&v.length>0)||values.some(v=>Array.isArray(v)&&!v.length))return result
      const value=JSON.stringify(result), size=2*(value.length+key.length)
      if(size>512*1024)return result
      while(saved.size>=128||bytes+size>8*1024*1024){
        const first=saved.keys().next().value
        bytes-=saved.get(first).size
        saved.delete(first)
      }
      saved.set(key,{value,size,until:now()+300000})
      bytes+=size
      return result
    }).finally(()=>pending.delete(key))
    pending.set(key,run)
    return structuredClone(await run)
  }
}
