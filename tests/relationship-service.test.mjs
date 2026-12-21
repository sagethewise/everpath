import test from 'node:test';
import assert from 'node:assert/strict';
import {createRelationshipService,parseLoot,parseQuestLinks} from '../scripts/relationship-service.mjs';
const source='supabase-archive';
const boss={instance_id:'189',instance_name:'Scarlet Monastery',kind:'dungeon',scope:'boss',boss:'Interrogator Vishas',encounter_id:'444',creature:null,evidence:'seen',wing_slug:'sm-graveyard',wing_status:'wing'};
const notable={...boss,scope:'notable',boss:null,encounter_id:null,evidence:null,wing_slug:null,wing_status:'parent-unassigned'};
test('loot inverse preserves distinct boss and unassigned references',async()=>{
 const raw={source,itemId:7683,total:2,rows:[boss,notable]};
 const service=createRelationshipService({rpc:async(n,p)=>{assert.equal(n,'everpath_item_instance_loot');assert.deepEqual(p,{p_id:7683});return raw}});
 assert.deepEqual(await service.loot(7683),raw);
 assert.throws(()=>parseLoot({...raw,rows:[{...notable,wing_slug:'sm-graveyard',wing_status:'wing'}]},7683));
 assert.throws(()=>parseLoot({...raw,rows:[{...boss,wing_slug:'dire-maul-east'}]},7683));
 assert.throws(()=>parseLoot(raw,1));
});
test('quest reward choices and editorial instance references remain separate',async()=>{
 const raw={source,questId:377,exists:true,rewardCount:1,rewards:[{id:'2033',name:"Ambassador's Boots",kind:'choice',evidence:'seen in WoW Forever'}],instances:[{slug:'stockade',evidence:'editorial-reference'}]};
 const service=createRelationshipService({rpc:async(n,p)=>{assert.equal(n,'everpath_quest_item_links');assert.deepEqual(p,{p_id:377});return raw}});
 assert.deepEqual(await service.quest(377),raw);
 assert.throws(()=>parseQuestLinks({...raw,exists:false},377));
 assert.throws(()=>parseQuestLinks({...raw,rewards:[{id:'0x20',name:'Invalid'}]},377));
});
test('database reverse lookup uses the same fourteen reviewed wing identities',async()=>{
 const {readFile}=await import('node:fs/promises');
 const wingDefinitions=JSON.parse(await readFile(new URL('../src/data/instance-wings.json',import.meta.url),'utf8'));
 const sql=await readFile(new URL('../supabase/migrations/20261220162201_everpath_loot_and_quest_relationship_reads.sql',import.meta.url),'utf8');
 assert.equal(wingDefinitions.length,14);
 for(const w of wingDefinitions){const value=[w.parentName,w.slug,w.guideSlug,w.wing].map(v=>v===null?'null':"'"+v.replaceAll("'","''")+"'").join(',');assert.ok(sql.includes('('+value+')'),w.slug)}
 assert.match(sql,/security invoker/);assert.match(sql,/revoke all on function public\.everpath_item_instance_loot\(bigint\) from public,anon,authenticated/);
});
test('reward item effects remain distinct from direct learning, recipe refs require matched spell and recorded trigger',()=>{
 const recipe={spellId:2543,spellName:"Westfall Stew",spellStatus:"matched",trigger:"use",triggerId:"6",recipes:[{name:"Westfall Stew",profession:"cooking"}],classes:[]};
 const proc={spellId:1293407,spellName:"Shadow Bolt",spellStatus:"pending",trigger:"chance on hit",triggerId:"2",recipes:[],classes:[]};
 const raw={source:"supabase-archive",questId:38,exists:true,rewardCount:1,rewardEvidence:"item-rewardFrom",directRewardDetailsIncluded:false,rewards:[{id:"728",name:"Recipe: Westfall Stew",kind:"fixed",evidence:"seen in WoW Forever",spellRefs:[recipe,proc]}],instances:[]};
 assert.deepEqual(parseQuestLinks(raw,38),raw);
 for(const bad of [{...recipe,spellId:0},{...recipe,spellStatus:"pending"},{...recipe,triggerId:"2"},{...proc,classes:[""]},{...recipe,recipes:[{name:"",profession:"cooking"}]}]){
  assert.throws(()=>parseQuestLinks({...raw,rewards:[{...raw.rewards[0],spellRefs:[bad]}]},38));
 }
});
