import test from 'node:test';
import assert from 'node:assert/strict';
import {createGatheringService} from '../scripts/gathering-atlas.mjs';
import {createWorldAtlasService} from '../scripts/world-atlas.mjs';
import {createProfessionSkillsService} from '../scripts/foreverdb-live.mjs';
import {createAcquisitionService} from '../scripts/collection-acquisition.mjs';
const snapshot=data=>({data,meta:{total:1},dataSource:'supabase-provider-archive',savedAt:'2026-12-19'});
const noNetwork=()=>{throw Error('Unexpected provider request')};
test('gathering archive is consulted without ForeverDB key',async()=>{
 const get=createGatheringService({env:{},fetchImpl:noNetwork,archiveReader:async(path,params)=>{
 assert.equal(path,'gathering/herbalism');assert.deepEqual(params,{zone:'1438'});
 return snapshot({nodes:[{name:'Peacebloom',item:{id:2447},skill:1}],zones:[{name:'Teldrassil',mapId:1438,nodes:[{name:'Peacebloom',spawnPoints:99}]}]});
 }});
 const r=await get('herbalism','Teldrassil',1438);assert.equal(r.sourceStatus,'supabase-snapshot');assert.equal(r.resources.find(v=>v.name==='Peacebloom').zoneCounts[0].count,99);
});
test('archived instance list retains distinct wing IDs and detail works without key',async()=>{
 const entries=[{id:99,name:'Test East',type:'Dungeon'},{id:100,name:'Test West',type:'Dungeon'}];
 const svc=createWorldAtlasService({env:{},fetchImpl:noNetwork,archiveReader:async(path,params)=>{
 if(path==='dungeons'){assert.deepEqual(params,{limit:100,offset:0});return snapshot(entries)}
 assert.equal(path,'dungeons/100');assert.deepEqual(params,{loot:'full'});return snapshot(entries[1]);
 }});
 const catalog=await svc.instances();assert.equal(catalog.status,'supabase-snapshot');assert.deepEqual(catalog.instances.map(x=>x.id),[99,100]);assert.equal((await svc.instances({id:100,loot:'full'})).instance.name,'Test West');
});
test('trainer archive uses the imported page parameters without requiring a live key',async()=>{
 const svc=createWorldAtlasService({env:{},fetchImpl:noNetwork,archiveReader:async(path,params)=>{
 assert.deepEqual(params,{limit:100,offset:0});return snapshot({trainers:path==='professions/alchemy'?[{id:123,name:'Test trainer',zone:'Teldrassil'}]:[]});
 }});
 const r=await svc.trainers({zone:'Teldrassil',training:'alchemy'});assert.equal(r.status,'supabase-snapshot');assert.equal(r.records[0].id,123);
});
test('profession recipe pages keep spell identity and recorded skill using the archive',async()=>{
 const read=createProfessionSkillsService({env:{},fetchImpl:noNetwork,archiveReader:async(path,params)=>{
 assert.equal(path,'professions/alchemy');assert.deepEqual(params,{limit:100,offset:0});return snapshot({recipes:[{spellId:321,name:'Test recipe',requiredSkill:75}]});
 }});
 const r=await read({slug:'alchemy'});assert.equal(r.sourceStatus,'supabase-snapshot');assert.equal(r.records[0].id,321);assert.equal(r.records[0].required,75);
});
test('acquisition serves exact item and seller IDs from the archive without a live key',async()=>{
 const get=createAcquisitionService({env:{},fetchImpl:noNetwork,archiveReader:async(path)=>{
 if(path==='items/12345')return snapshot({id:12345,name:'Test item',soldBy:[{id:123}]});
 assert.equal(path,'vendors/123');return snapshot({id:123,name:'Test seller',sells:[{itemId:12345,price:100}]});
 }});
 const r=await get({action:'detail',itemId:12345});assert.equal(r.item.status,'saved-archive');assert.equal(r.item.sources[0].vendorId,123);assert.equal(r.item.sources[0].sourceKind,'saved-archive');
});
test('quest planner uses canonical instance relation and chain with no live traffic when archive configured',async()=>{
 const calls=[];
 const entry={id:129,name:'Razorfen Downs',type:'Dungeon'};
 const svc=createWorldAtlasService({env:{FOREVERDB_API_KEY:'fixture'},fetchImpl:()=>{calls.push('live');throw Error('Unexpected live request')},archiveReader:async(path)=>{
 if(path==='dungeons')return snapshot([entry]);
 if(path==='dungeons/129')return snapshot(entry);
 return null;
 },questArchive:{configured:true,readInstanceQuests:async slug=>{assert.equal(slug,'razorfen-downs');return [{id:999,name:'Canonical quest',status:'indexed',evidence:'editorial-reference'}]},readCanonicalQuest:async id=>({quest:{id,name:'Quest '+id,chain:{previous:[],next:[]},starts:[],ends:[]}}),readQuest:async()=>null},archivedZone:async()=>null,readGuide:async()=>({guides:[],status:'available'})});
 const r=await svc.instances({questPlan:true,id:129,name:'Razorfen Downs'});
 assert.equal(r.canonicalInstanceLinks,1);assert.ok(r.quests.some(q=>q.id===999));assert.equal(calls.length,0);assert.equal(r.partial,true);
});
