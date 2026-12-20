/** DB-first catalogue adapters. No upstream fallback; missing details remain pending. */
const classes=new Set(['druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior']);
const professions=new Set(['alchemy','blacksmithing','cooking','enchanting','engineering','first-aid','fishing','herbalism','leatherworking','mining','skinning','tailoring','lockpicking']);
function paging(body){
 const {after=0,limit=50}=body;
 if(!Number.isSafeInteger(after)||after<0||!Number.isSafeInteger(limit)||limit<1||limit>100)throw Error('Invalid catalogue pagination');
 return {p_after:after,p_limit:limit};
}
export function createCatalogueServices({rpc}){
 if(typeof rpc!=='function')throw Error('Invalid catalogue archive adapter');
 return {
  async spells(body={}){
   const p=paging(body),classSlug=body.class??null,search=body.search??null;
   if(classSlug!==null&&!classes.has(classSlug))throw Error('Invalid class');
   if(search!==null&&(typeof search!=='string'||search.length>100))throw Error('Invalid spell search');
   return rpc('everpath_spell_catalogue_page',{...p,p_class:classSlug,p_search:search});
  },
  async professions(body={}){
   const p=paging(body);
   if(!professions.has(body.profession))throw Error('Invalid profession');
   return rpc('everpath_profession_recipe_page',{p_profession:body.profession,...p});
  }
 };
}
