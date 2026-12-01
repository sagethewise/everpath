#!/usr/bin/env node
/** Build a small public, provisional quest-starter atlas from the user's v239 audit. */
import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const src = path.join(root,'imports/staging/api-readiness/world-services-coverage-v239.json');
const dest = path.join(root,'public/atlas/quest-starters-v2311.json');
if (!fs.existsSync(src)) throw new Error(`Audit missing: ${src}. Run world-services-audit-v239.mjs first.`);
const audit=JSON.parse(fs.readFileSync(src,'utf8'));
if (audit.mode !== 'api' || !audit.coverage) throw new Error('Refusing offline or malformed audit.');
const mapNames={1438:'Teldrassil',1457:'Darnassus',1411:'Durotar',1413:'The Barrens',1454:'Orgrimmar',1456:'Thunder Bluff',1458:'Undercity'};
const maps={1438:'teldrassil.webp',1457:'darnassus.webp',1411:'durotar.webp',1413:'the-barrens.webp',1454:'orgrimmar.webp',1456:'thunder-bluff.webp',1458:'undercity.webp'};
const grouped=new Map();
let examined=0,excluded=0, skippedUnknownMap=0;
for(const [questZone,zone] of Object.entries(audit.coverage)){
 for(const s of zone.questStarterCandidates??[]){
  examined++;
  const mapId=s.zoneMapId;
  const xy=s.coordinates;
  if(!Number.isInteger(mapId)||!maps[mapId]){skippedUnknownMap++;continue;}
  if(!xy||![xy.x,xy.y].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100)){excluded++;continue;}
  if(!['npc','object','item'].includes(s.starterType)){excluded++;continue;}
  const id=Number.isInteger(s.starterId)?s.starterId:null;
  const name=typeof s.starterName==='string'?s.starterName:'Unknown starter';
  const key=[mapId,s.starterType,id??`name:${name}`,xy.x,xy.y].join('|');
  if(!grouped.has(key))grouped.set(key,{id:key,mapId,mapName:mapNames[mapId],type:s.starterType,starterId:id,name,x:xy.x,y:xy.y,sourceLabels:[],seenInForever:null,verification:'candidate_unverified',coordinateStatus:'raw_not_calibrated',questZones:[],quests:[]});
  const v=grouped.get(key);
  if(typeof s.source==='string'&&!v.sourceLabels.includes(s.source))v.sourceLabels.push(s.source);
  if(!v.questZones.includes(questZone))v.questZones.push(questZone);
  if(Number.isInteger(s.questId)&&!v.quests.some(q=>q.id===s.questId))v.quests.push({id:s.questId,name:typeof s.questName==='string'?s.questName:`Quest ${s.questId}`});
 }
}
const output={schemaVersion:1,generatedAt:new Date().toISOString(),source:'ForeverDB.net',sourceUrl:'https://foreverdb.net',status:'PROVISIONAL - NOT APPROVED AS VERIFIED LOCATIONS',coordinatePolicy:'Raw percentage coordinates; image calibration is untested',maps:Object.entries(maps).map(([id,file])=>({id:Number(id),name:mapNames[id],imagePath:`/maps/${file}`,continent:['Darnassus','Teldrassil','Durotar','The Barrens','Orgrimmar','Thunder Bluff'].includes(mapNames[id])?'Kalimdor':'Eastern Kingdoms'})),points:[...grouped.values()],stats:{examined,excluded,skippedUnknownMap,points:grouped.size}};
fs.mkdirSync(path.dirname(dest),{recursive:true});
fs.writeFileSync(dest,JSON.stringify(output,null,2)+'\n');
console.log(`Generated ${dest} | ${output.points.length} provisional markers; ${excluded} invalid/no coordinates; ${skippedUnknownMap} unsupported map IDs.`);
