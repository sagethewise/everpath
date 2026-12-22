import {createRelationshipService} from './relationship-service.mjs';
import {createNpcCatalogueService} from './npc-catalogue-service.mjs';
import {npcPlace} from '../src/lib/npc-place.mjs';
import {createRecipeItemService} from './recipe-item-service.mjs';
import {itemFacts,readItem} from './link-preview.mjs';
/** Only saved data; never call the game provider from catalogue requests. */
const id=v=>Number.isSafeInteger(v)&&v>0&&v<=100000000;
export function createItemCatalogueService({rpc}){
 if(typeof rpc!=='function')throw Error('Invalid archive adapter');
 const place=(npcId,zone)=>createNpcCatalogueService({rpc}).detail({id:Number(npcId)}).then(r=>npcPlace(r.npc,zone)).catch(()=>null);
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
   const [loot,sources,facts]=await Promise.all([createRelationshipService({rpc}).loot(itemId),createRecipeItemService({rpc})({id:itemId}).then(x=>x.sources),readItem(rpc,itemId).then(itemFacts)].map(p=>p.catch(()=>null)));
   // Where a vendor stands or a creature lives belongs on the item page itself.
   const [placed,creatures]=await Promise.all([
    sources&&Promise.all(sources.map(async s=>({...s,place:s.kind==='vendor'&&s.sourceId?await place(s.sourceId,s.zone):null}))),
    Promise.all(r.creatures.map(async(c,i)=>({...c,place:i<12?await place(c.id):null})))]);
   return {...r,creatures,...(loot?{loot}:{}),...(placed?{sources:placed}:{}),...(facts?{facts}:{})};
  }
 };
}
