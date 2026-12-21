import test from 'node:test';import assert from 'node:assert/strict';
import {projectWingCatalogue,scopeWingGuide,scopeWingJournal,wingDefinition} from '../scripts/dungeon-wings.mjs';
import {createWorldAtlasService} from '../scripts/world-atlas.mjs';
import definitions from '../src/data/instance-wings.json' with {type:'json'};
test('all 14 wing display records use unique slugs and the unchanged real parent ID',()=>{
 const parents=[...new Set(definitions.map(w=>w.parentName))].map((name,i)=>({name,id:100+i,kind:'dungeon',minLevel:1,coordinates:{x:1,y:1},bosses:[{name:'Parent boss'}]}));
 const rows=projectWingCatalogue(parents);assert.equal(rows.length,14);assert.equal(new Set(rows.map(r=>r.wingSlug)).size,14);assert.equal(new Set(rows.map(r=>r.id)).size,5);assert.ok(rows.every(r=>r.id===parents.find(p=>p.name===r.parentName).id&&r.coordinates===null&&r.bosses.length===0));
});
test('wing detail excludes parent loot, quests, unassigned/shared bosses, and rejects another parent ID',async()=>{
 const archiveReader=async path=>path==='dungeons/189'?{data:{id:189,name:'Scarlet Monastery',kind:'dungeon',bosses:[{name:'Library boss',loot:[{itemId:1,name:'Book'}]},{name:'Armory boss',loot:[{itemId:2,name:'Sword'}]}],trashLoot:[{itemId:3,name:'Trash'}],notableLoot:[{itemId:4,name:'Notable'}],quests:[{id:5,name:'Parent quest'}]}}:null;
 const service=createWorldAtlasService({env:{},archiveReader,readGuide:async()=>({status:'published',guides:[{slug:'scarlet-monastery',payload:{bosses:[{name:'Library boss',wing:'Library'},{name:'Armory boss',wing:'Armory'}]}}]})});
 const r=await service.instances({id:189,loot:'full',wingSlug:'sm-library'});assert.equal(r.instance.id,189);assert.equal(r.instance.wingSlug,'sm-library');assert.deepEqual(r.journal.bosses.map(v=>v.name),['Library boss']);assert.deepEqual(r.journal.trash,[]);assert.deepEqual(r.journal.notable,[]);assert.deepEqual(r.journal.quests,[]);assert.equal(r.journal.trashProvided,false);
 await assert.rejects(service.instances({id:189,loot:'full',wingSlug:'dire-maul-east'}),/Invalid wing identity/);
});
test('lower and upper guides cannot cross-contaminate, missing guide fails closed',()=>{
 const d=wingDefinition('upper-blackrock'),g=scopeWingGuide({guides:[{slug:'lower-blackrock',payload:{bosses:[{name:'Wrong'}]}}]},d);
 assert.equal(g.guides.length,0);assert.deepEqual(scopeWingJournal({bosses:[{name:'Wrong'}]},g).bosses,[]);
});
test('wing quest planner reads only its canonical slug; no parent instance or zone lookup',async()=>{
 const paths=[];const service=createWorldAtlasService({env:{},archiveReader:async path=>{paths.push(path);return path==='dungeons'?{data:[{id:349,name:'Maraudon',kind:'dungeon'}],dataSource:'supabase-provider-archive'}:null},readGuide:async()=>({guides:[],status:'published'}),questArchive:{configured:true,readInstanceQuests:async slug=>{assert.equal(slug,'maraudon-earth');return [{id:8,name:'Wing quest',status:'indexed'}]},readCanonicalQuest:async id=>({quest:{id,name:'Wing quest',chain:{previous:[],next:[]}}}),readQuest:async()=>null},archivedZone:async()=>{throw Error('Unexpected parent zone')}});
 const r=await service.instances({questPlan:true,id:349,name:'Maraudon: Earth Song Falls'});assert.deepEqual(paths,['dungeons']);assert.deepEqual(r.quests.map(q=>q.id),[8]);assert.equal(r.partial,true);
});
