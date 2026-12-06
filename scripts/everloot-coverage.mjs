import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createEverlootClient} from './everloot-client.mjs';
import {createEverlootGatheringService} from './everloot-gathering.mjs';
const files={skinning:'gathering-skinning-reference',fishing:'gathering-fishing-reference',mining:'gathering-mining-reference',herbalism:'gathering-reference'};
const candidates=[];
for(const [profession,file] of Object.entries(files)){
 const data=JSON.parse(await readFile(new URL('../src/data/'+file+'.json',import.meta.url),'utf8')).data;
 const unique=new Map();
 for(const zone of data.zones){
  const rows=profession==='skinning'?zone.beasts:profession==='fishing'?zone.pools:zone.nodes;
  for(const row of Array.isArray(rows)?rows:[]){
   const name=row?.name;
   if(typeof name!=='string'||!name.trim()||/leveling wildlife|open water|training band/i.test(name))continue;
   const gameId=profession==='skinning'&&Number.isSafeInteger(row.creatureId)&&row.creatureId>0?row.creatureId:null;
   const key=JSON.stringify([name.trim().toLowerCase(),gameId]);
   if(!unique.has(key))unique.set(key,{profession,name,gameId,zones:[]});
   unique.get(key).zones.push(zone.name);
  }
 }
 candidates.push(...unique.values());
}
const offset=Number(process.env.EVERLOOT_OFFSET??0);
const limit=Number(process.env.EVERLOOT_LIMIT??40);
if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(limit)||limit<1||limit>40)throw Error('Invalid survey batch');
const stage=createEverlootGatheringService({lookup:createEverlootClient({maxPerHour:100})});
const rows=[];
for(const candidate of candidates.slice(offset,offset+limit)){
 const {zones,...query}=candidate;
 try{
  const result=await stage(query);
  rows.push({...query,zones,status:result.status,matches:result.candidates.length,reportedPinCount:result.reportedPinCount??null});
 }catch(e){rows.push({...query,zones,status:'error',error:String(e.message)});if(/budget|rate limited/i.test(e.message))break;}
}
const summary={candidateCount:candidates.length,offset,attempted:rows.length,nextOffset:offset+rows.length,complete:offset+rows.length>=candidates.length,byProfession:{}};
for(const profession of Object.keys(files)){
 const group=rows.filter(r=>r.profession===profession);
 summary.byProfession[profession]={total:candidates.filter(r=>r.profession===profession).length,attempted:group.length,matched:group.filter(r=>r.status==='candidate').length,ambiguous:group.filter(r=>r.status==='ambiguous').length,missing:group.filter(r=>r.status==='not-found').length,errors:group.filter(r=>r.status==='error').length,reportedPins:group.reduce((n,r)=>n+(r.reportedPinCount??0),0)};
}
await mkdir('imports',{recursive:true});
await writeFile('imports/everloot-coverage.json',JSON.stringify({summary,rows},null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
