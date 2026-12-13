/** Dungeon quest discovery: explicit dungeon relations, exact dungeon zone and reviewed ID seeds only. */
import {name,id,list,norm,num,text,zoneName,questSide,contacts,source,chain} from './atlas-fields.mjs';
const RFD='https://foreverdb.net/dungeon/129-razorfen-downs';
export const QUEST_SEEDS={onyxiaslair:[
 {id:6502,name:'Drakefire Amulet',stage:'before',side:'Alliance',sourceUrl:'https://foreverdb.net/quest/6502-drakefire-amulet',attunement:true},
 {id:6602,name:'Blood of the Black Dragon Champion',stage:'before',side:'Horde',sourceUrl:'https://foreverdb.net/quest/6602-blood-of-the-black-dragon-champion',attunement:true}
],razorfendowns:[
 {id:6626,name:'A Host of Evil',stage:'before',side:'Both',sourceUrl:'https://foreverdb.net/quest/6626-a-host-of-evil'},
 {id:3523,name:'Scourge of the Downs',stage:'inside',side:'Both',sourceUrl:'https://foreverdb.net/quest/3523-scourge-of-the-downs'},
 {id:3525,name:'Extinguishing the Idol',stage:'inside',side:'Both',sourceUrl:'https://foreverdb.net/quest/3525-extinguishing-the-idol'},
 {id:3341,name:'Bring the End',stage:'before',side:'Horde',sourceUrl:'https://foreverdb.net/quest/3341'},
 {id:3636,name:'Bring the Light',stage:'before',side:'Alliance',sourceUrl:'https://foreverdb.net/quest/3636'},
 {id:96773,name:"The Coldbringer's Eye",stage:'before',side:'',sourceUrl:'https://foreverdb.net/quest/96773-the-coldbringers-eye'},
 {id:97196,name:"The Coldbringer's Eye",stage:'before',side:'',sourceUrl:'https://foreverdb.net/quest/97196-the-coldbringers-eye'}
]};
export function normalizeQuestCandidate(row,dungeon,{explicit=false,seed=null}={}){
 const q=row?.quest??row,questId=id(q?.id??q?.questId),questName=name(q);if(!questId||!questName||q.notImplemented===true)return null;
 const target=norm(dungeon),zone=zoneName(q.zone),starts=contacts(q.starts),ends=contacts(q.ends);
 const inside=c=>norm(c.instance)===target;
 if(!explicit&&!seed&&norm(zone)!==target&&![...starts,...ends].some(inside))return null;
 const stage=starts.length?(starts.some(inside)?'inside':starts.some(c=>c.zone&&!c.instance)?'before':seed?.stage??'unknown'):seed?.stage??'unknown';
 return {id:questId,name:questName,level:num(q.level),requiredLevel:num(q.requiredLevel),side:questSide(q.side??q.faction)||seed?.side||'',zone,starts,ends,stage,source:source(q.source),knownInForever:typeof q.knownInForever==='boolean'?q.knownInForever:null,attunement:seed?.attunement===true,linkEvidence:explicit?'dungeon-api':seed?'reviewed-id':'exact-dungeon-zone',sourceUrl:'https://foreverdb.net/quest/'+questId,chain:q.chain&&typeof q.chain==='object'?chain(q.chain):null};
}
export async function createQuestPlan({get,dungeon,dungeonId,editorial=[],guideStatus='not-configured'}){
 const editorialSeeds=editorial.filter(q=>id(q.id)&&name(q)).map(q=>({id:q.id,name:q.name,stage:q.phase==='inside'?'inside':['before','entrance','outdoor'].includes(q.phase)?'before':'unknown',side:q.faction??'',sourceUrl:q.source??'https://foreverdb.net/quest/'+q.id,attunement:q.attunement===true}));
 const seeds=[...new Map([...(QUEST_SEEDS[norm(dungeon)]??[]),...editorialSeeds].map(q=>[q.id,q])).values()],merged=new Map(seeds.map(q=>[q.id,{...q,level:null,requiredLevel:null,zone:'',starts:[],ends:[],source:'Dungeon Diaries / reviewed quest ID; live details pending',knownInForever:null,linkEvidence:'reviewed-id'}]));
 let partial=false,explicitAvailable=false,zoneAvailable=false;
 if(dungeonId){try{const raw=await get('dungeons/'+dungeonId,{loot:'full'}),d=raw?.data??raw,qs=d?.quests??d?.dungeonQuests;explicitAvailable=Array.isArray(qs);for(const q of list(qs)){const v=normalizeQuestCandidate(q,dungeon,{explicit:true,seed:seeds.find(s=>s.id===(q.id??q.questId))});if(v)merged.set(v.id,v)}}catch{partial=true}}
 try{for(let offset=0;offset<200;offset+=100){const raw=await get('quests',{zone:dungeon,limit:100,offset}),d=raw?.data??raw,rows=Array.isArray(d)?d:d?.quests;if(!Array.isArray(rows)){partial=true;break}zoneAvailable=true;for(const q of rows){const qid=q.id??q.questId,old=merged.get(qid),seed=seeds.find(s=>s.id===qid);const v=normalizeQuestCandidate(q,dungeon,{explicit:old?.linkEvidence==='dungeon-api',seed});if(v)merged.set(v.id,v)}const total=num(raw?.meta?.total);if(rows.length<100||(total!==null&&offset+rows.length>=total))break;if(offset===100)partial=true}}catch{partial=true}
 // Hydrate every instance with the same bounded budget; remaining quests load when opened.
 const candidates=[...merged.values()].filter(q=>!q.chain||!q.starts?.length);
 let hydrated=0;for(const old of candidates.slice(0,6)){try{const raw=await get('quests/'+old.id),data=raw?.data??raw;if(data?.notImplemented===true){merged.delete(old.id);continue}const seed=seeds.find(s=>s.id===old.id);const v=normalizeQuestCandidate(data,dungeon,{explicit:old.linkEvidence==='dungeon-api'||old.linkEvidence==='exact-dungeon-zone',seed});if(v&&v.id===old.id){merged.set(v.id,{...v,linkEvidence:old.linkEvidence,attunement:old.attunement===true||v.attunement});hydrated++}else partial=true}catch{partial=true;break}}
 const chainRecords=[...merged.values()].filter(q=>q.chain!==null&&q.chain!==undefined).length;
 const chainLinked=[...merged.values()].filter(q=>q.chain?.previous?.length||q.chain?.next?.length).length;
 const quests=[...merged.values()].sort((a,b)=>a.stage.localeCompare(b.stage)||(a.requiredLevel??999)-(b.requiredLevel??999)||a.name.localeCompare(b.name));
 return {quests,editorial,guideStatus,partial:partial||!explicitAvailable,explicitAvailable,zoneAvailable,chainRecords,chainLinked,hydrated,sourceUrl:norm(dungeon)==='razorfendowns'?RFD:'https://foreverdb.net/dungeons',checkedAt:new Date().toISOString()};
}
