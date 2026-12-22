import {createRelationshipService} from './relationship-service.mjs';
import {createRecipeItemService} from './recipe-item-service.mjs';
/** Only saved data; never call the game provider from catalogue requests. */
const id=v=>Number.isSafeInteger(v)&&v>0&&v<=100000000;
export function createItemCatalogueService({rpc}){
 if(typeof rpc!=='function')throw Error('Invalid archive adapter');
 return {
  async page({after=0,limit=50,search=null}={}){
   if(!(after===0||id(after))||!Number.isSafeInteger(limit)||limit<1||limit>100||search!==null&&(typeof search!=='string'||search.length>100))throw Error('Invalid item catalogue query');
   const r=await rpc('everpath_item_catalogue_page',{p_after:after,p_limit:limit,p_search:search?.trim()||null});
   if(r?.source!=='supabase-archive'||!Array.isArray(r.rows)||r.rows.length>limit||r.nextAfter!==null&&(!id(r.nextAfter)||r.nextAfter<=after))throw Error('Item archive unavailable');
   return r;
  },
  async detail({id:itemId,links=false}={}){
   if(!id(itemId))throw Error('Invalid item ID');
   if(links===true)return createRelationshipService({rpc}).loot(itemId);
   if(links!==false)throw Error('Invalid links flag');
   const r=await rpc('everpath_item_catalogue_detail',{p_id:itemId});
   if(r?.source!=='supabase-archive'||r.item!==null&&r.item?.id!==itemId||!['recipes','quests','spells','creatures'].every(k=>Array.isArray(r[k])))throw Error('Item archive unavailable');
   if(!r.item)return r;
   // Extra sections come along so the page needs no further requests; without them the item still opens.
   const [loot,sources]=await Promise.all([createRelationshipService({rpc}).loot(itemId),createRecipeItemService({rpc})({id:itemId}).then(x=>x.sources)].map(p=>p.catch(()=>null)));
   return {...r,...(loot?{loot}:{}),...(sources?{sources}:{})};
  }
 };
}
