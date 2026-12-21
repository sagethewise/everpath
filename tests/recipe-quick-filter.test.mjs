import test from 'node:test';
import assert from 'node:assert/strict';
import {filterRecipeCatalogue} from '../src/lib/recipe-quick-filter.mjs';
import {readFileSync} from 'node:fs';
const item=(name,required,reagent='Water')=>({name,required,category:'Elixir',tierName:'Apprentice',reagents:[{name:reagent}]});
const recipes=[item('B',100,'Peacebloom'),item('A',50),item('C',150),item('D',null)];
const filter=(extra={})=>filterRecipeCatalogue(recipes,{query:'',filter:'all',currentSkill:100,minRequired:null,maxRequired:null,sort:'skill',...extra},r=>r.required).map(r=>r.name);
test('skill quick filters distinguish met, higher and unknown at inclusive thresholds',()=>{
 assert.deepEqual(filter({filter:'available'}),['A','B']);
 assert.deepEqual(filter({filter:'locked'}),['C']);
 assert.deepEqual(filter({filter:'unknown'}),['D']);
 assert.deepEqual(filter({filter:'available',currentSkill:99}),['A']);
 assert.deepEqual(filter(),['A','B','C','D']);
});
test('recipe and reagent search, range and sort combine without inventing unknown requirements',()=>{
 assert.deepEqual(filter({query:' peaceBLOOM '}),['B']);
 assert.deepEqual(filter({minRequired:100,maxRequired:150}),['B','C']);
 assert.deepEqual(filter({minRequired:150,maxRequired:100}),[]);
 assert.deepEqual(filter({filter:'unknown',minRequired:1}),[]);
 assert.deepEqual(filterRecipeCatalogue([item('Z',1),item('A',50)],{query:'',filter:'all',currentSkill:100,minRequired:null,maxRequired:null,sort:'name'},r=>r.required).map(r=>r.name),['A','Z']);
});
test('recipe explorer uses one local profession picker, themed quick filters and existing skill persistence',()=>{
 const toolbar=readFileSync(new URL('../src/views/RecipeQuickFilters.tsx',import.meta.url),'utf8');
 const page=readFileSync(new URL('../src/views/Professions.tsx',import.meta.url),'utf8');
 const explorer=readFileSync(new URL('../src/views/LiveRecipes.tsx',import.meta.url),'utf8');
 const css=readFileSync(new URL('../src/views/recipe-quick-filters.css',import.meta.url),'utf8');
 assert.match(toolbar,/aria-pressed=\{p.filter===key\}/);
 assert.match(toolbar,/hidden=\{!advanced\}/);
 assert.match(toolbar,/disabled=\{!ready\}/);
 assert.match(page,/mode==='level'&&<section className="profession-picker"/);
 assert.match(page,/<LiveRecipes professions=\{professions\} skillReady=\{skillReady\}/);
 assert.match(explorer,/onSkillChange=\{onSkillChange\}/);
 assert.doesNotMatch(explorer,/className="ep-recipe-filters"/);
 assert.match(css,/var\(--f-base\)/);
 assert.match(css,/var\(--f-primary\)/);
 assert.match(css,/@media\(max-width:760px\)/);
});
