import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compactTrainerSkills} from '../scripts/compact-trainer-skills.mjs';
function original(raw){
 const m=new Map();
 for(const t of raw.records)for(const l of t.lessons){if(typeof l.skill!=='number'||!Number.isSafeInteger(l.skill)||l.skill<1)continue;const k=l.name.trim().toLowerCase();const rows=m.get(k)??[];rows.push(l);m.set(k,rows)}
 return [...m].filter(([,v])=>new Set(v.map(x=>x.id)).size===1&&new Set(v.map(x=>x.skill)).size===1).map(([k,v])=>[k,v[0].skill]);
}
test('compact trainer index matches every original name on current source',()=>{
 const raw=JSON.parse(readFileSync(new URL('../src/data/eg-link-trainers.json',import.meta.url),'utf8'));
 assert.deepEqual(compactTrainerSkills(raw),original(raw));
 assert.ok(Buffer.byteLength(JSON.stringify(compactTrainerSkills(raw)))<Buffer.byteLength(JSON.stringify(raw)));
});
test('duplicate observations retained, conflicting IDs and skills excluded',()=>{
 const raw={records:[{lessons:[{name:' A ',id:1,skill:10},{name:'a',id:1,skill:10},{name:'B',id:2,skill:20},{name:'b',id:3,skill:20},{name:'C',id:4,skill:30},{name:'c',id:4,skill:31},{name:'D',id:5,skill:null},{name:'E',id:6,skill:0}]}]};
 assert.deepEqual(compactTrainerSkills(raw),[['a',10]]);
});
