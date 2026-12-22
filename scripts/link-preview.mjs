/** Small facts for the card shown over item, quest and spell links. Saved archive only: never calls the game data provider. */
import {text,num,id,list,name} from './atlas-fields.mjs';
import {normalizeItemTooltip} from './item-tooltip.mjs';
const drop=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==null&&v!==undefined&&v!==''&&v!==false&&!(Array.isArray(v)&&!v.length)));
const iconUrl=v=>typeof v==='string'&&/^https:\/\/(?:foreverdb\.net\/icons|sabqnocmojsvqchufplj\.supabase\.co\/storage\/v1\/object\/public\/everpath-media\/icons\/foreverdb)\/\d+\.webp$/.test(v)?v:'';
/** What an item does and who can use it, from its saved record; empty fields are left out. */
export function itemFacts(raw){
 const v=normalizeItemTooltip(raw);if(!v?.name)return null;
 const skill=raw.requiredSkill,faction=raw.requiredFaction,rank=num(skill?.skill);
 return drop({name:v.name,icon:iconUrl(raw.icon),quality:text(raw.quality,20),slot:v.slot==='Non-equippable'?'':v.slot,type:v.itemType||text(raw.class,60),itemLevel:v.itemLevel||null,requiredLevel:v.requiredLevel>1?v.requiredLevel:null,binding:v.binding,unique:v.unique===true,
  damage:v.damage&&v.damage.min!==null&&v.damage.max!==null?{min:v.damage.min,max:v.damage.max}:null,speed:v.speed||null,armor:v.armor||null,stats:v.stats.slice(0,20),
  effects:v.effects.filter(e=>e.description).slice(0,10).map(e=>drop({trigger:e.trigger,text:e.description})),
  classes:v.classes,skill:text(skill?.profession)?drop({profession:text(skill.profession),rank}):null,faction:text(faction?.name)?drop({name:text(faction.name),standing:text(faction.standingName,40)}):null,sellPrice:v.sellPriceCopper||null,
  unconfirmed:v.statsConfirmed===false||v.speculation||v.betaEvent||Boolean(v.dataFromBuild)});
}
/** The card over a link: the same facts, cut to what fits. */
export function itemPreview(raw){
 const v=itemFacts(raw);if(!v)return null;
 const {sellPrice,...rest}=v;
 return {...rest,...(v.stats?{stats:v.stats.slice(0,8)}:{}),...(v.effects?{effects:v.effects.slice(0,3).map(e=>({...e,text:e.text.slice(0,400)}))}:{})};
}
// The provider stores "Npc #257750" when it only knows the number.
const known=v=>/^(?:npc|object|item) #\d+$/i.test(name(v))?'':name(v);
const contacts=rows=>list(rows).filter(c=>name(c)).slice(0,8).map(c=>({id:id(c.id),type:text(c.type,20),name:known(c),place:{zone:text(c.zone)||null,instance:text(c.instance)||null,x:c.zone&&!c.instance?num(c.coordinates?.x):null,y:c.zone&&!c.instance?num(c.coordinates?.y):null}}));
/** Who gives a quest, where it ends and what it asks for; empty lists are left out. `full` must be the record of the same quest. */
export function questFacts(quest,full){
 const saved=full?.quest?.id===quest.id&&full.quest.name===quest.name?full.quest:null;
 if(!saved)return null;
 const facts=drop({starts:contacts(saved.starts),ends:contacts(saved.ends),objectives:list(saved.objectives).filter(o=>name(o)).slice(0,12).map(o=>drop({name:name(o),count:num(o.count)>1?o.count:null,classic:num(o.count)>1&&/classic/i.test(text(o.countSource))}))});
 return Object.keys(facts).length?facts:null;
}
/** The saved quest record; the quest page still works without it. */
export const readQuest=(rpc,questId)=>rpc('everpath_read_quest',{p_id:questId}).catch(()=>null);
export function questPreview(quest,full){
 if(!quest?.name)return null;
 const facts=questFacts(quest,full),saved=facts?full.quest:null,start=facts?.starts?.[0],side=text(quest.side,20);
 return drop({name:quest.name,level:num(quest.level)||null,requiredLevel:num(quest.requiredLevel)||null,side:side==='both'?'':side,zone:text(quest.zone)||start?.place.instance,
  start:start?drop({name:start.name,zone:start.place.instance||start.place.zone}):null,
  objectives:facts?.objectives?.slice(0,4).map(({name:label,count})=>drop({name:label,count})),
  rewards:[...list(saved?.rewards),...list(saved?.rewardChoices)].map(name).filter(Boolean).slice(0,4)});
}
export function spellPreview(r){
 const s=r?.data;if(!name(s))return null;
 return drop({name:name(s),icon:iconUrl(r.cdnIcon)||iconUrl(s.icon),rank:text(s.rank,40),school:text(s.school,40),requiredLevel:num(s.requiredLevel)||null,castTimeMs:num(s.castTimeMs)||null,cooldownMs:num(s.cooldownMs)||null,range:num(s.rangeYards?.max)||null,cost:list(s.costs).map(c=>text(c?.text,60)).filter(Boolean).join(', '),description:text(s.description,500)});
}
/** The saved item record, or null when there is none. */
export async function readItem(rpc,id){const r=await rpc('everpath_read_provider_payload',{p_path:'items/'+id,p_params:{}});return r?.data?.id===id?r.data:null}
export function createLinkPreviews({rpc}){
 const read={
  items:async id=>itemPreview(await readItem(rpc,id)),
  quests:async id=>{const [r,full]=await Promise.all([rpc('everpath_quest_catalogue_detail',{p_id:id}),readQuest(rpc,id)]);return r?.quest?.id===id?questPreview(r.quest,full):null},
  spells:async id=>{const r=await rpc('everpath_read_workshop_record',{p_kind:'spell',p_key:String(id)});return Number(r?.data?.id)===id?spellPreview(r):null}
 };
 return (kind,id)=>read[kind](id);
}
