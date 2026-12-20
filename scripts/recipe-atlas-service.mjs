const kinds=new Set(['trainer','vendor','drop','npc','quest']);
const evidence=new Set(['provider_vendor','provider_creature','addon_interaction','quest_start']);
const normalize=v=>typeof v==='string'?v.trim().toLowerCase():'';
const coord=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100;
export function createRecipeAtlasService({rpc}){
 return async ({sources}={})=>{
  if(!Array.isArray(sources)||sources.length>80)throw Error('Invalid recipe source batch');
  const input=sources.map(s=>{if(!s||!kinds.has(s.kind)||!Number.isSafeInteger(s.id)||s.id<1||s.id>999999999||typeof s.name!=='string'||!s.name.trim()||s.name.length>180||s.zone!=null&&(typeof s.zone!=='string'||s.zone.length>120))throw Error('Invalid recipe source');return {kind:s.kind,id:s.id,name:s.name.trim(),zone:s.zone?.trim()||null}});
  if(!input.length)return {source:'supabase-archive',matches:[]};
  const raw=await rpc('everpath_resolve_recipe_atlas_sources',{p_sources:input});
  if(raw?.source!=='supabase-archive'||!Array.isArray(raw.matches))throw Error('Invalid recipe source response');
  const matches=raw.matches.filter(m=>{const v=input[m?.index];return Number.isSafeInteger(m?.index)&&v&&v.kind===m.kind&&v.id===m.id&&normalize(v.name)===normalize(m.name)&&typeof m.zone==='string'&&m.zone.length>0&&m.zone.length<=120&&(!v.zone||normalize(v.zone)===normalize(m.zone))&&coord(m.x)&&coord(m.y)&&evidence.has(m.evidence)}).map(m=>({index:m.index,kind:m.kind,id:m.id,name:m.name,zone:m.zone,x:m.x,y:m.y,evidence:m.evidence,observed:m.observed===true}));
  return {source:'supabase-archive',matches:matches.slice(0,240)};
 };
}
