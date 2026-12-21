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
  async classJournal(body={}){
   if(!classes.has(body.class))throw Error('Invalid class');
   const r=await rpc('everpath_class_journal',{p_class:body.class});
   if(r?.source!=='supabase-archive'||r.class!==body.class||!Array.isArray(r.rows)||!Array.isArray(r.trainers)||!Array.isArray(r.quests))throw Error('Class archive unavailable');
   return r;
  },
  async questReputation(body={}){
   if(!Number.isSafeInteger(body.id)||body.id<1||body.id>999999999)throw Error('Invalid quest');
   const r=await rpc('everpath_quest_reputation',{p_id:body.id});
   if(r?.source!=='supabase-archive'||r.id!==body.id||!Array.isArray(r.requirements)||!Array.isArray(r.rewards))throw Error('Reputation archive unavailable');
   return r;
  },
  async reputation(body={}){
   const p=paging(body),search=body.search??null;
   if(search!==null&&(typeof search!=='string'||search.length>100))throw Error('Invalid reputation search');
   const r=await rpc('everpath_reputation_catalogue',{...p,p_search:search});
   if(r?.source!=='supabase-archive'||!Array.isArray(r.rows)||r.rows.length>p.p_limit)throw Error('Reputation archive unavailable');
   return r;
  },
  async reputationDetail(body={}){
   if(!Number.isSafeInteger(body.id)||body.id<1||body.id>999999999)throw Error('Invalid faction');
   const r=await rpc('everpath_reputation_detail',{p_id:body.id});
   if(r?.source!=='supabase-archive'||r.faction!==null&&r.faction?.id!==body.id)throw Error('Reputation archive unavailable');
   return r;
  },
  async professions(body={}){
   const p=paging(body);
   if(!professions.has(body.profession))throw Error('Invalid profession');
   return rpc('everpath_profession_recipe_page',{p_profession:body.profession,...p});
  }
 };
}
