/** Stable, zone-independent colors. Labels/glyphs remain useful without color vision. */
export const ATLAS_CATEGORIES=[
 {id:'quest',label:'Quest contacts',color:'#f5d26d',glyph:'!'},
 {id:'trainer',label:'Trainers',color:'#b8a1ff',glyph:'T'},
 {id:'general-supplies',label:'General supplies',color:'#e8c08b',glyph:'G'},
 {id:'weapons',label:'Weapons / smiths',color:'#f17d75',glyph:'W'},
 {id:'leather-armor',label:'Leather armor',color:'#c89a6d',glyph:'L'},
 {id:'cloth-armor',label:'Cloth armor',color:'#eea4d7',glyph:'C'},
 {id:'mail-armor',label:'Mail armor',color:'#91aabd',glyph:'M'},
 {id:'plate-armor',label:'Plate armor',color:'#b6cad8',glyph:'P'},
 {id:'armor',label:'Armor / shields',color:'#7ca5d6',glyph:'A'},
 {id:'trade-supplies',label:'Trade supplies',color:'#c9a3ed',glyph:'S'},
 {id:'cooking-supplies',label:'Cooking supplies',color:'#f5a26b',glyph:'C'},
 {id:'food-drink',label:'Food / drink',color:'#e8afca',glyph:'F'},
 {id:'innkeeper',label:'Innkeepers',color:'#5ad4c4',glyph:'I'},
 {id:'auction-house',label:'Auctioneers',color:'#f8dc7c',glyph:'A'},
 {id:'bank',label:'Bankers',color:'#a7ce91',glyph:'B'},
 {id:'flight-master',label:'Flight masters',color:'#7dcfe9',glyph:'F'},
 {id:'stable-master',label:'Stable masters',color:'#b9c87c',glyph:'S'},
 {id:'repair',label:'Repair services',color:'#daaf93',glyph:'R'},
 {id:'reagents',label:'Reagents',color:'#df9fe9',glyph:'R'},
 {id:'profession-supplies',label:'Profession supplies',color:'#a4bfe3',glyph:'S'},
 {id:'vendor',label:'Other vendors',color:'#9cc4c9',glyph:'V'},
 {id:'npc',label:'Other NPCs',color:'#a7b5bb',glyph:'N'},
 {id:'herbalism',label:'Herbs',color:'#8bd19e',glyph:'✿'},
 {id:'mining',label:'Ore / veins',color:'#e5ad70',glyph:'O'},
 {id:'skinning',label:'Skinning',color:'#d2ac7e',glyph:'S'},
 {id:'fishing',label:'Fishing',color:'#7bcce5',glyph:'F'},
 {id:'dungeon',label:'Dungeons',color:'#8eb7fc',glyph:'D'},
 {id:'hunter-pet',label:'Hunter Pets',color:'#b5d395',glyph:'P'},
 {id:'raid',label:'Raids',color:'#f39cb1',glyph:'R'}
];
const byId=new Map(ATLAS_CATEGORIES.map(c=>[c.id,c]));
export const atlasCategory=id=>byId.get(id)??byId.get('npc');
const text=v=>typeof v==='string'?v.toLowerCase():'';
export function npcCategories(npc){
 const title=[npc.title,npc.specialty,npc.vendorType,...(npc.roles??[]),...(Array.isArray(npc.services)?npc.services:[])].map(text).join(' '),name=text(npc.name),roles=(npc.roles??[]).map(text),ids=[];
 const add=(id,test)=>{if(test&&!ids.includes(id))ids.push(id)};
 add('innkeeper',/inn\s?keeper/.test(title+' '+name));add('auction-house',/auction(eer| house| service)/.test(title));add('bank',/banker|bank services/.test(title));add('flight-master',/flight master|gryphon master|wind rider master|hippogryph master|bat handler/.test(title));add('stable-master',/stable master/.test(title));
 add('trainer',roles.some(r=>r.includes('trainer'))||/\btrainer\b|weapon master/.test(title));
 add('general-supplies',/general (suppl|goods)|general merchant/.test(title));add('weapons',/weapon\s?smith|weapons?|bowyer|gunsmith|gun merchant|axesmith|swordsmith|macesmith/.test(title)&&!ids.includes('trainer'));
 add('leather-armor',/leather (armor|armour)/.test(title));add('cloth-armor',/cloth (armor|armour)/.test(title));add('mail-armor',/mail (armor|armour)/.test(title));add('plate-armor',/plate (armor|armour)/.test(title));
 add('armor',!/leather|cloth|mail|plate/.test(title)&&/armor|armour|shields/.test(title));
 add('trade-supplies',/trade (suppl|goods)/.test(title));add('cooking-supplies',/cooking (suppl|goods)/.test(title));add('reagents',/reagent/.test(title));
 add('food-drink',!ids.includes('innkeeper')&&/food|drink|bread|baker|butcher|meat|fruit|mushroom|fishmonger|wine|ale|tavern/.test(title));
 add('profession-supplies',!/trainer/.test(title)&&/suppl/.test(title)&&/alchemy|herbal|mining|skinning|fishing|tailor|leatherwork|blacksmith|engineering|enchant/.test(title));add('repair',/\brepairs?\b|repairer/.test(title));
 add('quest',roles.some(r=>r.includes('quest'))||npc.kind==='quest');
 if(!ids.length)ids.push(npc.isVendor||npc.kind==='vendor'||roles.includes('vendor')?'vendor':'npc');
 return ids;
}
export function entryCategory(entry){if(entry.category)return atlasCategory(entry.category);if(entry.kind==='quest')return atlasCategory('quest');if(entry.kind==='resource')return atlasCategory(entry.profession||'herbalism');if(entry.kind==='npc')return atlasCategory((entry.categories??npcCategories(entry)).find(c=>c!=='quest')??(entry.isVendor?'vendor':'npc'));return atlasCategory('npc')}
export function npcInGroup(entry,group){const ids=entry.categories??npcCategories(entry);return group==='all'||(group==='vendors'?entry.isVendor===true:group==='quest'?ids.includes('quest'):group==='services'?ids.some(i=>['innkeeper','auction-house','bank','flight-master','stable-master','repair'].includes(i)):ids.includes(group))}
