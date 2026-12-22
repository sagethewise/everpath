import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {stepLevels,talentOrderCaveat,talentOrders} from '../src/data/talent-order.ts';
import {rotations} from '../src/data/rotation.ts';
import {classHtml} from '../scripts/guide-html.mjs';
/** [tree, name, tier, max rank, [[required talent, ranks]]] from the saved class archive, build 1.60.1.71346. */
const trees=JSON.parse(readFileSync(new URL('./fixtures/talent-nodes.json',import.meta.url)));
const complete=v=>Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==='string'&&x.trim());
test('every specialization has a talent order',()=>assert.deepEqual(Object.keys(talentOrders).sort(),Object.keys(rotations).sort()));
for(const [key,guide] of Object.entries(talentOrders))test(key+' spends 51 points the game would allow, in that order',()=>{
 const nodes=trees[key.split(':')[0]],spent=new Map();
 for(const {talent,ranks} of guide.steps){
  const node=nodes.find(n=>n[1]===talent);assert.ok(node,talent);const [tree,,tier,max,required]=node;
  const below=nodes.filter(n=>n[0]===tree&&n[2]<tier).reduce((sum,n)=>sum+(spent.get(n[1])??0),0);
  assert.ok(below>=(tier-1)*5,`${talent} needs ${(tier-1)*5} points below it, has ${below}`);
  for(const [name,rank] of required)assert.ok((spent.get(name)??0)>=rank,`${talent} needs ${name}`);
  spent.set(talent,(spent.get(talent)??0)+ranks);assert.ok(ranks>0&&spent.get(talent)<=max,talent+' over its maximum');
 }
 assert.equal([...spent.values()].reduce((a,b)=>a+b,0),51);
 const levels=stepLevels(guide.steps);assert.equal(levels[0].from,10);assert.equal(levels.at(-1).to,60);
 assert.equal(guide.notes.length,3);for(const n of guide.notes){assert.ok(spent.has(n.talent),n.talent);assert.ok(complete(n.why),n.talent)}
});
test('notes that name an arrival level agree with the order',()=>{
 for(const [key,guide] of Object.entries(talentOrders)){const levels=stepLevels(guide.steps);
  for(const n of guide.notes){const said=n.why[1].match(/^Arrives (at|around) level (\d+)|from level (\d+) on/);if(!said)continue;
   const at=levels.find(s=>s.talent===n.talent).from,level=Number(said[2]??said[3]);assert.ok(said[1]==='around'?Math.abs(at-level)<=3:at===level,`${key} ${n.talent} is at ${at}`)}}
});
test('the talents a rotation asks for are part of the order',()=>{
 for(const [key,guide] of Object.entries(rotations)){const talents=new Set(trees[key.split(':')[0]].map(n=>n[1])),taken=new Set(talentOrders[key].steps.map(s=>s.talent));
  for(const list of guide.lists)for(const s of list.steps)if(s.spell&&talents.has(s.spell))assert.ok(taken.has(s.spell),key+' '+s.spell)}
});
test('the order is in the page before scripts run',()=>{
 assert.ok(complete(talentOrderCaveat));
 const html=classHtml({className:'druid',spec:{key:'cat',name:'Feral Cat'}});assert.match(html,/<h2>Talent order<\/h2>/);assert.match(html,/Level 10-14: <strong>Ferocity<\/strong> 5/);
});
