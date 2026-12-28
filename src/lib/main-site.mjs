import names from '../data/instance-names.json' with {type:'json'};
import {dungeonPath,dungeonRoute} from './dungeon-path.mjs';
import {classRoute} from './class-path.mjs';
/** Dungeons, raids and classes are read on Dungeon Diaries. Everpath only sends people there. */
export const MAIN_SITE='https://zindangunlukleri.com';
const hubs={en:'/en/games/hub/world-of-warcraft-forever',tr:'/oyun/hub/world-of-warcraft-forever',de:'/de/spiele/hub/world-of-warcraft-forever'};
export const raids=['barrow-deeps','hyjal-summit','onyxias-lair'];
export const dungeonSlugs=Object.keys(names).filter(slug=>!raids.includes(slug));
/** The page that replaced an Everpath address, in the visitor's language; null when the page is still here. */
export function movedAddress(address,language='en'){
 const [path,query='']=String(address).split('?'),hub=MAIN_SITE+(hubs[language]??hubs.en),params=new URLSearchParams(query);
 if(path==='/dungeons'){
  if(['npc','item','quest'].some(kind=>params.has(kind)))return null;
  const known=dungeonRoute(dungeonPath(params.get('instance')??'').split('?')[0]);
  return known?movedAddress('/dungeons/'+known,language):hub+'?view=dungeon-guides#articles';
 }
 const slug=dungeonRoute(path);
 if(slug&&Object.hasOwn(names,slug))return hub+(raids.includes(slug)?'/raid/':'/dungeon/')+slug;
 if(path==='/class-journal')return hub+'/class';
 return classRoute(path)?hub+'/class/'+path.slice('/classes/'.length):null;
}
/** Single records used to open inside the dungeon journal. */
export function recordAddress(address){
 const [path,query='']=String(address).split('?'),params=new URLSearchParams(query);
 if(path!=='/dungeons')return null;
 for(const [kind,page] of [['npc','/npcs/'],['item','/items/'],['quest','/quests/']]){const id=params.get(kind);if(id&&/^[1-9]\d{0,8}$/.test(id))return page+id}
 return null;
}
const languageRules=[['tr','tr.*'],['de','de.*'],['en',null]];
/** Redirects for vercel.json. The first language of the browser decides; search engines send none and get English. */
export function movedRedirects(){
 const rule=(source,to,has=[])=>languageRules.map(([language,value])=>{const conditions=[...has,...(value?[{type:'header',key:'accept-language',value}]:[])];return {source,destination:MAIN_SITE+hubs[language]+to,permanent:true,...(conditions.length?{has:conditions}:{})}});
 const record=(kind,page)=>({source:'/dungeons',destination:page+':id',permanent:true,has:[{type:'query',key:kind,value:'(?<id>[1-9]\\d{0,8})'}]});
 return [record('npc','/npcs/'),record('item','/items/'),record('quest','/quests/'),
  ...rule('/dungeons','?view=dungeon-guides#articles'),
  ...rule('/dungeons/:slug('+raids.join('|')+')','/raid/:slug'),
  ...rule('/dungeons/:slug('+dungeonSlugs.join('|')+')','/dungeon/:slug'),
  ...rule('/class-journal','/class'),...rule('/classes/:name([a-z]+)','/class/:name'),...rule('/classes/:name([a-z]+)/:spec([a-z-]+)','/class/:name/:spec')];
}
