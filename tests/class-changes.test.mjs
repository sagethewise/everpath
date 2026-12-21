import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeClassChanges,readArchivedClassChanges} from '../scripts/class-changes.mjs';
const record=(id,cls='Druid')=>({id,name:'Spell '+id,class:cls,direction:'buff',date:'2026-12-13',build:'1.60.1.71346',changes:[{field:'Cooldown',rank:'Rank 1',before:'18 sec',after:'15 sec'}],moreChanges:4});
test('class changes present exact direction and recorded values, not raw objects or unrelated classes',()=>{
 const rows=normalizeClassChanges([record(1),record(2,'Warrior'),{...record(3),changes:[{field:'Tooltip',before:{secret:'no'},after:'new'}]}],'druid');
 assert.equal(rows.length,2);assert.equal(rows[0].direction,'buff');assert.equal(rows[0].changes[0].before,'18 sec');assert.equal(rows[0].changes[0].after,'15 sec');assert.equal(rows[1].changes[0].before,null);
});
test('archive reads all pages, filters exact class and refuses incomplete pages',async()=>{
 const a=Array.from({length:100},(_,i)=>record(i+1,'Warrior')),b=[record(101)],reader=async(_,p)=>({data:p.offset?b:a,meta:{total:101,build:'1.60.1.71346'}});
 assert.equal((await readArchivedClassChanges(reader,'druid')).data[0].id,101);
 await assert.rejects(readArchivedClassChanges(async(_,p)=>p.offset?null:reader(_,p),'druid'));
});
