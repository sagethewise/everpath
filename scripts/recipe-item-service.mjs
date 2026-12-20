const validId=v=>Number.isSafeInteger(v)&&v>0&&v<=100000000;
const canonicalId=v=>typeof v==='string'&&/^[1-9]\d{0,8}$/.test(v)?Number(v):v;
const text=v=>typeof v==='string'&&v.trim()?v.trim().slice(0,180):null;
const evidence={vendor:new Set(['vendor_listing']),gathering:new Set(['gathering_reference','catch_observation']),addon:new Set(['loot_window_context'])};
const professions=new Set(['herbalism','mining','skinning','fishing']);
export function createRecipeItemService({rpc}){
 return async ({id,name=null}={})=>{
  if(!validId(id)||name!==null&&(typeof name!=='string'||!name.trim()||name.length>180))throw Error('Invalid item lookup');
  const raw=await rpc('everpath_recipe_item_sources',{p_item_id:id,p_name:name});
  if(raw?.source!=='supabase-archive')throw Error('Item archive unavailable');
  const item=raw.item, canonical=text(item?.name);
  if(canonicalId(item?.id)!==id||!canonical||name!==null&&canonical.toLowerCase()!==name.trim().toLowerCase())return {source:'supabase-archive',item:null,sources:[]};
  const sources=(Array.isArray(raw.sources)?raw.sources:[]).filter(s=>s&&Object.hasOwn(evidence,s.kind)&&evidence[s.kind].has(s.evidence)&&text(s.name)&&text(s.zone)).slice(0,36).map(s=>({kind:s.kind,name:text(s.name),zone:text(s.zone),evidence:s.evidence,profession:professions.has(s.profession)?s.profession:null,sourceId:validId(canonicalId(s.source_id))?canonicalId(s.source_id):null}));
  return {source:'supabase-archive',item:{id,name:canonical,quality:text(item.quality)},sources};
 };
}
