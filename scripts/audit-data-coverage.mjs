/** Measure saved source scope and the same adapters used by the UI. No network or credentials. */
import fs from 'node:fs';
import {egWorld,observedNpcs,observedQuests,observedGathering,flightNodes} from './world-data.mjs';
import {createGatheringService} from './gathering-atlas.mjs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const n=v=>String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');
const position=r=>r.coordinates||r.positions?.length;
const byEntity=rows=>[...new Map(rows.map(v=>[v.id,v])).values()];
export async function buildCoverage(){
 const modules=[];
 const add=(id,label,records,{mapped=records.filter(position).length,sourceRecords=records.length,sources=['eg-link'],note='',unit='records',eligible=records.length}={})=>modules.push({id,label,unit,sources,sourceRecords,imported:records.length,eligible,mapped,unmapped:records.length-mapped,status:records.length?'partial':'gap',note});
 add('quests','Quests',egWorld.quests,{sourceRecords:egWorld.sourceInventory.questEntities,mapped:egWorld.quests.filter(q=>q.starts.some(c=>c.coordinates)).length,note:'Only observed contacts/objective activity enter the saved quest list. Unobserved client/test quests are excluded.'});
 add('quest-starts','Quest starts',egWorld.quests.filter(q=>q.starts.length),{mapped:egWorld.quests.filter(q=>q.starts.some(c=>c.coordinates)).length});
 add('quest-turn-ins','Quest turn-ins',egWorld.quests.filter(q=>q.ends.length),{mapped:egWorld.quests.filter(q=>q.ends.some(c=>c.coordinates)).length});
 add('quest-objectives','Quest objectives',egWorld.quests.filter(q=>q.objectives.length||q.objectiveObservations.length),{mapped:egWorld.quests.filter(q=>q.objectiveObservations.some(o=>o.positions.length)).length,note:'Count-increase positions are observations, not exact target spawns.'});
 add('quest-prerequisites','Prerequisite evidence',egWorld.quests.filter(q=>q.prerequisiteEvidence),{sourceRecords:egWorld.sourceInventory.prerequisiteQuests,mapped:0,note:'Common completion histories are candidates, not confirmed prerequisite rules.'});
 add('npcs','NPCs and services',byEntity(egWorld.npcs),{sourceRecords:egWorld.sourceInventory.npcEntities,mapped:new Set(egWorld.npcs.filter(position).map(v=>v.id)).size,unit:'NPC identities',note:`${egWorld.npcs.length} NPC / zone records. Missing locations remain searchable through all saved zones.`});
 for(const kind of ['profession','class','weapon'])add(kind+'-trainers',kind[0].toUpperCase()+kind.slice(1)+' trainers',egWorld.trainers.filter(t=>t.trainingKind===kind),{note:'Only explicit source type, title or skill IDs determine the training filter.'});
 add('vendors','Vendors',egWorld.vendors,{sourceRecords:egWorld.sourceInventory.vendorEntities});add('vendor-items','Vendor inventory lines',egWorld.vendors.flatMap(v=>v.items),{sourceRecords:egWorld.sourceInventory.vendorLines,mapped:0,unit:'inventory lines',note:'Historical union; standing prices remain separate. Missing prices remain unknown.'});
 const zones=[...new Set([...read('src/data/world-navigation.json').pins.map(p=>p.name),...Object.values(egWorld.maps),'Darkspear Islands','Zephras Isle'])].sort();
 const get=createGatheringService({env:{},fetchImpl:()=>{throw Error('Offline audit must never call a provider')}});
 const zoneReports=zones.map(zone=>({zone,mapId:Number(Object.keys(egWorld.maps).find(k=>egWorld.maps[k]===zone))||null,mapAvailable:false,modules:{}}));
 const files=new Set(fs.readdirSync(path.join(root,'public/maps')));
 const specials={'Deadwind Pass':'deadwing-pass.webp',"Un'Goro Crater":'ungoro-crater.webp','Shen’Dralas':'shendralas.webp'};
 for(const z of zoneReports){const file=specials[z.zone]??z.zone.toLowerCase().replace(/['’]/g,'').replace(/ /g,'-')+'.webp';z.mapAvailable=files.has(file);const rows=observedNpcs(z.zone),qs=observedQuests(z.zone);for(const [key,values]of [['npcs',rows],['quests',qs],['trainers',rows.filter(v=>v.roles.includes('Trainer'))],['flight-paths',flightNodes().filter(f=>f.positions.some(p=>p.zone===z.zone))],['hunter-pets',egWorld.hunterPets.beasts.filter(b=>b.positions.some(p=>p.zone===z.zone))]])z.modules[key]={imported:values.length,eligible:values.length,mapped:values.filter(v=>position(v)).length};
  for(const slug of ['herbalism','mining','skinning','fishing']){const reference=await get(slug,z.zone,z.mapId),obs=observedGathering(slug,z.zone);const values=[...reference.resources.filter(r=>r.zones.some(v=>n(v)===n(z.zone))),...obs];z.modules[slug]={imported:values.length,eligible:values.length,mapped:values.filter(r=>r.positions?.some(p=>p.zone===z.zone)).length,observed:obs.length};}
 }
 for(const slug of ['herbalism','mining','skinning','fishing']){const counts=zoneReports.map(z=>z.modules[slug]);const total=counts.reduce((a,c)=>a+c.imported,0);add(slug,slug[0].toUpperCase()+slug.slice(1),Array.from({length:total},()=>({})),{mapped:counts.reduce((a,c)=>a+c.mapped,0),sources:['eg-link','foreverdb','local-reference'],unit:'resource / zone links',note:'Includes separately labelled reference search areas and explicit gathering observations.'})}
 add('flight-paths','Flight masters',flightNodes());add('flight-routes','Flight routes',egWorld.flights.routes,{sourceRecords:egWorld.sourceInventory.flightRoutes,mapped:0,unit:'directed route variants',note:'Exact observed hops, durations, standing costs and Frequent Flier ranks. No reverse routes inferred.'});
 for(const key of ['ships','zeppelins'])add(key,key,[],{sourceRecords:null,mapped:0,sources:[],note:'No permitted verified route dataset connected yet.'});
 add('portals','Teleport destinations',egWorld.flights.teleports,{note:'Observed landing positions only. Origin links and portal schedules are unknown.'});
 add('instances','Dungeon / raid entrances',read('src/data/instance-reference.json').instances,{sources:['foreverdb','local-reference'],note:'Saved partial reference; live index and details use existing authenticated endpoints.'});
 const mounts=read('src/data/blizzard-mounts.json').mounts,recipes=read('src/data/blizzard-recipes.json').recipes;
 add('mounts','Mounts',mounts,{mapped:0,sources:['blizzard','local-reference'],note:'Identity catalog; acquisition completeness is separate from media coverage.'});
 add('mount-acquisition','Mount teaching-item links',read('src/data/collection-item-links.json').mounts,{mapped:0,sources:['local-reference'],note:'Teaching-item links and source leads do not prove current availability.'});
 add('recipes','Profession recipes',recipes,{mapped:0,sources:['blizzard'],note:'Saved catalog across 13 professions; ForeverDB profession list uses 12 distinct slugs.'});
 const materials=[...new Set(recipes.flatMap(r=>(r.reagents??[]).map(i=>i.itemId??i.id).filter(Boolean)))];add('materials','Recipe materials',materials,{mapped:0,sources:['blizzard']});
 add('hunter-pets','Hunter beasts',egWorld.hunterPets.beasts,{sourceRecords:egWorld.sourceInventory.hunterBeasts,note:'Includes observed tames and Beast Lore reports, including untameable reports. Creature positions are sightings/deaths.'});
 add('maps','Zone maps',zoneReports,{mapped:zoneReports.filter(z=>z.mapAvailable&&z.mapId).length,eligible:zoneReports.filter(z=>z.mapAvailable).length,sources:['local-reference'],note:'Existing map assets retained. Mapped means known UI map ID, not independent artwork calibration.'});
 
 return {sourceInventory:egWorld.sourceInventory,schemaVersion:1,generatedAt:egWorld.generatedAt,upstreamCommit:egWorld.upstreamCommit,scope:'Saved, selected source observations. Counts are not whole-game totals. Eligible means reachable by current UI adapters before user filters; actual visible counts are measured in the browser.',sources:[{id:'eg-link',name:'Efficient Games / EG Link',url:egWorld.source,license:egWorld.license,mode:'versioned-observations',builds:egWorld.builds,commit:egWorld.upstreamCommit,datasetFiles:egWorld.datasets.length},{id:'foreverdb',name:'ForeverDB',url:'https://foreverdb.net/developers',license:'Provider API terms; visible attribution retained',mode:'server-on-demand',limits:{minute:25,day:4500},upstreamTotal:null},{id:'blizzard',name:'Blizzard Game Data API',url:'https://develop.battle.net/documentation/world-of-warcraft',license:'Blizzard API terms',mode:'saved-catalog-and-server-lookups'},{id:'local-reference',name:'Existing curated references and map assets',url:'https://github.com/sagethewise/everpath',license:'Per-record source attribution; no new bulk redistribution',mode:'labelled-reference'}],modules,zones:zoneReports,quality:{invalidFlightHops:egWorld.flights.routes.filter(r=>r.hops[0]!==r.from||r.hops.at(-1)!==r.to).length,...egWorld.rejected,unmappedMapIds:egWorld.unmappedMapIds,duplicateNpcKeys:egWorld.npcs.length-new Set(egWorld.npcs.map(v=>`${v.id}:${v.zone}`)).size,duplicateQuestIds:egWorld.quests.length-new Set(egWorld.quests.map(v=>v.id)).size},datasets:egWorld.datasets};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=await buildCoverage();fs.writeFileSync(path.join(root,'src/data/data-coverage.json'),JSON.stringify(report,null,2)+'\n');fs.writeFileSync(path.join(root,'src/data/eg-world-summary.json'),JSON.stringify({maps:egWorld.maps,trainerIds:egWorld.trainers.map(t=>t.id)})+'\n');
 console.log(JSON.stringify({modules:report.modules.length,zones:report.zones.length,mapAssets:report.zones.filter(z=>z.mapAvailable).length,quality:report.quality}));
}
