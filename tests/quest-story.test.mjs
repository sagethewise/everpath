import test from 'node:test';
import assert from 'node:assert/strict';
import {questStory} from '../src/lib/quest-story.mjs';
import {questStep,setRewards} from '../scripts/quest-steps.mjs';
const node=(id,name,side='both',heroClass)=>({id,name,side,status:'detailed',previousDepth:0,nextDepth:0,...(heroClass?{heroClass}:{})});
const next=(fromId,toId,relation='Next quest')=>({fromId,toId,relation,direction:'next'}),before=(fromId,toId,relation='Next quest')=>({fromId,toId,relation,direction:'previous'});
const graph=(rootId,nodes,edges)=>({rootId,truncated:false,depthLimit:16,nodes,edges});
const names=steps=>steps.map(s=>s.quests.map(v=>v[0].name+(v.length>1?'×'+v.length:'')));
const nodes=[node(1,'Offer','Alliance','druid'),node(2,'Device'),node(3,'To Deliana','Alliance'),node(4,'To Mokvar','Horde'),node(5,'Belt','Alliance','druid'),node(6,'Belt','Alliance','mage'),node(7,'Belt','Horde','druid')];
const edges=[next(1,2),next(2,3),next(2,4),next(3,5),next(3,6),next(4,7)];
test('a quest of one faction and class shows only that faction and class',()=>{
 const {tracks}=questStory(graph(1,nodes,edges));
 assert.deepEqual(tracks.map(t=>[t.side,names(t.before),names(t.after)]),[['Alliance',[],[['Device'],['To Deliana'],['Belt']]]]);
 assert.equal(tracks[0].after[2].quests[0][0].id,5);
});
test('a shared quest gets one track per faction where they differ, with class versions as one entry',()=>{
 const {tracks}=questStory(graph(2,nodes,edges.slice(1)));
 assert.deepEqual(tracks.map(t=>[t.side,names(t.after)]),[['Alliance',[['To Deliana'],['Belt×2']]],['Horde',[['To Mokvar'],['Belt']]]]);
});
test('identical factions share one track and unnamed references stay out',()=>{
 const {tracks}=questStory(graph(2,[node(1,'A'),node(2,'B'),node(3,'C'),node(9,'Quest #9',null)],[before(1,2),before(9,2),next(2,3)]));
 assert.deepEqual(tracks.map(t=>[t.side,names(t.before),names(t.after)]),[[null,[['A']],[['C']]]]);
});
test('no links means no chain',()=>assert.deepEqual(questStory(graph(1,[node(1,'A')],[])).tracks,[]));
test('a chain cut off by the archive says so',()=>{
 const g=graph(1,[node(1,'A'),{...node(2,'B'),nextDepth:16}],[next(1,2)]);
 assert.equal(questStory({...g,truncated:true}).later,true);assert.equal(questStory(g).later,false);
});
test('baked steps know the giver, the goals, the class and the set pieces',()=>{
 assert.deepEqual(questStep(8905),{step:{giver:'Deliana',place:'Ironforge',goals:[{name:'Winterspring Blood Sample',count:15},{name:'Wildheart Bracers',count:1}]},heroClass:'druid'});
 assert.deepEqual(setRewards(8905).map(r=>r.name),['Feralheart Bracers']);assert.deepEqual(setRewards(2),[]);assert.deepEqual(questStep(1e9),{});
});
