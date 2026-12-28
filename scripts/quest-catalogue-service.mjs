import {parseEligibility} from '../src/lib/eligibility-model.mjs';
import {createQuestGraphService} from './quest-graph-service.mjs';
import {createRelationshipService} from './relationship-service.mjs';
import {questStep,setRewards} from './quest-steps.mjs';
import {questFacts,readQuest} from './link-preview.mjs';
/** Canonical database-only quest catalogue. No external provider fallback. */
const validId=v=>Number.isSafeInteger(v)&&v>0&&v<=999999999;
export function createQuestCatalogueService({rpc}){
 if(typeof rpc!=='function')throw Error('Invalid archive adapter');
 return {
  async page({after=0,limit=50,search=null,faction=null}={}){
   if(!(after===0||validId(after))||!Number.isSafeInteger(limit)||limit<1||limit>100||search!==null&&(typeof search!=='string'||search.length>100))throw Error('Invalid quest catalogue query');
   if(faction!==null&&!['alliance','horde'].includes(faction))throw Error('Invalid faction');
   const r=await rpc(faction?'everpath_quest_catalogue_faction_page':'everpath_quest_catalogue_page',{p_after:after,p_limit:limit,p_search:search?.trim()||null,...(faction?{p_faction:faction}:{})});
   if(r?.source!=='supabase-archive'||!Array.isArray(r.rows)||r.rows.length>limit||r.nextAfter!==null&&(!validId(r.nextAfter)||r.nextAfter<=after))throw Error('Quest archive unavailable');
   return r;
  },
  async detail({id,links=false,graph=false,eligibility=false}={}){
   if(!validId(id))throw Error('Invalid quest ID');
   if(typeof graph!=='boolean'||typeof links!=='boolean'||typeof eligibility!=='boolean'||Number(graph)+Number(links)+Number(eligibility)>1)throw Error('Invalid query flags');
   if(eligibility)return parseEligibility(await rpc('everpath_quest_eligibility',{p_id:id}),id);
   if(graph)return createQuestGraphService({rpc})(id);
   if(links===true)return createRelationshipService({rpc}).quest(id);
   if(links!==false)throw Error('Invalid links flag');
   const r=await rpc('everpath_quest_catalogue_detail',{p_id:id});
   if(r?.source!=='supabase-archive'||r.quest!==null&&(r.quest?.id!==id||!Array.isArray(r.quest.chain?.previous)||!Array.isArray(r.quest.chain?.next)))throw Error('Quest archive unavailable');
   if(!r.quest)return r;
   const [related,full]=await Promise.all([createRelationshipService({rpc}).quest(id).catch(()=>null),readQuest(rpc,id)]),facts=questFacts(r.quest,full);
   const {heroClass}=questStep(id),given=related&&!related.rewards.length?setRewards(id):[];
   return {...r,quest:{...r.quest,...(heroClass?{heroClass}:{})},...(related?{related:given.length?{...related,rewards:given,rewardCount:given.length}:related}:{}),...(facts?{facts}:{})};
  }
 };
}
