import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compactTrainerSkills,lessonKey} from '../scripts/compact-trainer-skills.mjs';
const lesson=(id,name,skill)=>({id,name,skill});
test('keeps a lesson only when every trainer lists the same skill for the same spell',()=>{
 const rows=compactTrainerSkills({records:[{lessons:[lesson(1,'Copper Bar',1),lesson(2,'Mixed',50),lesson(3,'No skill',null)]},{lessons:[lesson(1,' copper bar ',1),lesson(2,'Mixed',60),lesson(4,'Copper Bar',20)]}]});
 assert.deepEqual(rows,[['1:copper bar',1],['4:copper bar',20]]);
});
test('gives the same answer as the full trainer file for every lesson',()=>{
 const source=JSON.parse(readFileSync(new URL('../src/data/eg-link-trainers.json',import.meta.url),'utf8')),index=new Map(compactTrainerSkills(source)),all=new Map();
 for(const t of source.records)for(const l of t.lessons)if(Number.isSafeInteger(l.skill)&&l.skill>=1){const k=lessonKey(l.id,l.name);all.set(k,(all.get(k)??new Set()).add(l.skill))}
 for(const [key,skills] of all)assert.equal(index.get(key)??null,skills.size===1?[...skills][0]:null,key);
});
