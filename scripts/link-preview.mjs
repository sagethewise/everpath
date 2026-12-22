/** Small facts for the card shown over item, quest and spell links. Saved archive only: never calls the game data provider. */
import {text,num,list,name} from './atlas-fields.mjs';
import {normalizeItemTooltip} from './item-tooltip.mjs';
const drop=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==null&&v!==undefined&&v!==''&&v!==false&&!(Array.isArray(v)&&!v.length)));
const iconUrl=v=>typeof v==='string'&&/^https:\/\/(?:foreverdb\.net\/icons|sabqnocmojsvqchufplj\.supabase\.co\/storage\/v1\/object\/public\/everpath-media\/icons\/foreverdb)\/\d+\.webp$/.test(v)?v:'';
export function itemPreview(raw){
 const v=normalizeItemTooltip(raw);if(!v?.name)return null;
 return drop({name:v.name,icon:iconUrl(raw.icon),quality:text(raw.quality,20),slot:v.slot==='Non-equippable'?'':v.slot,type:v.itemType||text(raw.class,60),itemLevel:v.itemLevel||null,requiredLevel:v.requiredLevel>1?v.requiredLevel:null,binding:v.binding,
  damage:v.damage&&v.damage.min!==null&&v.damage.max!==null?{min:v.damage.min,max:v.damage.max}:null,speed:v.speed||null,armor:v.armor||null,stats:v.stats.slice(0,8),
  effects:v.effects.filter(e=>e.description).slice(0,3).map(e=>({trigger:e.trigger,text:e.description.slice(0,400)})),
  unconfirmed:v.statsConfirmed===false||v.speculation||v.betaEvent});
}
export function questPreview(quest,full){
 if(!quest?.name)return null;
 const saved=full?.quest?.id===quest.id&&full.quest.name===quest.name?full.quest:null;
 const start=list(saved?.starts).find(s=>name(s)),side=text(quest.side,20);
 return drop({name:quest.name,level:num(quest.level)||null,requiredLevel:num(quest.requiredLevel)||null,side:side==='both'?'':side,zone:text(quest.zone)||text(start?.instance),
  start:start?drop({name:name(start),zone:text(start.instance)||text(start.zone)}):null,
  objectives:list(saved?.objectives).filter(o=>name(o)).slice(0,4).map(o=>drop({name:name(o),count:o.count>1?o.count:null})),
  rewards:[...list(saved?.rewards),...list(saved?.rewardChoices)].map(name).filter(Boolean).slice(0,4)});
}
export function spellPreview(r){
 const s=r?.data;if(!name(s))return null;
 return drop({name:name(s),icon:iconUrl(r.cdnIcon)||iconUrl(s.icon),rank:text(s.rank,40),school:text(s.school,40),requiredLevel:num(s.requiredLevel)||null,castTimeMs:num(s.castTimeMs)||null,cooldownMs:num(s.cooldownMs)||null,range:num(s.rangeYards?.max)||null,cost:list(s.costs).map(c=>text(c?.text,60)).filter(Boolean).join(', '),description:text(s.description,500)});
}
export function createLinkPreviews({rpc}){
 const read={
  items:async id=>{const r=await rpc('everpath_read_provider_payload',{p_path:'items/'+id,p_params:{}});return r?.data?.id===id?itemPreview(r.data):null},
  // Quest givers and objectives are extra; the card still works without them.
  quests:async id=>{const [r,full]=await Promise.all([rpc('everpath_quest_catalogue_detail',{p_id:id}),rpc('everpath_read_quest',{p_id:id}).catch(()=>null)]);return r?.quest?.id===id?questPreview(r.quest,full):null},
  spells:async id=>{const r=await rpc('everpath_read_workshop_record',{p_kind:'spell',p_key:String(id)});return Number(r?.data?.id)===id?spellPreview(r):null}
 };
 return (kind,id)=>read[kind](id);
}
