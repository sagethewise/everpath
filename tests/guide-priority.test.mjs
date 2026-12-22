import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {dungeonTactics,raidTactics,raidBossTactic,raidMechanicsBySlug,raidMechanics,bossTactic,wingTactics} from '../src/data/dungeon-tactics.ts';
import {raidLoot} from '../src/data/raid-loot.ts';
import {scopeWingGuide,wingDefinition} from '../scripts/dungeon-wings.mjs';
import {dungeonSlug} from '../src/lib/dungeon-path.mjs';
import {rotations} from '../src/data/rotation.ts';
import {splitLists} from '../src/lib/rotation-layout.ts';
import {statPriority} from '../src/data/stat-priority.ts';
const wings=JSON.parse(readFileSync(new URL('../src/data/instance-wings.json',import.meta.url)));
const names=JSON.parse(readFileSync(new URL('../src/data/instance-names.json',import.meta.url)));
const complete=v=>Array.isArray(v)&&v.length===3&&v.every(x=>typeof x==='string'&&x.trim());
test('every tactic is written in Turkish, English and German and belongs to a real wing',()=>{
 for(const d of dungeonTactics){
  for(const w of d.wings){assert.ok(wings.some(x=>x.parentSlug===d.slug)?wings.some(x=>x.slug===w.slug&&x.parentSlug===d.slug&&(x.wing??x.name)===w.wing):w.slug===d.slug&&names[w.slug]===w.wing,w.slug);assert.ok(complete(w.pull));assert.ok(w.trash.length);for(const x of w.trash)assert.ok(complete(x.tip),x.name)}
  for(const b of d.bosses){assert.ok(b.roles.length,b.boss);for(const r of b.roles)assert.ok(complete(r.tip),b.boss+' '+r.role)}
 }
});
test('role advice is specific: no sentence is reused between bosses',()=>{
 const tips=[...dungeonTactics.map(d=>d.bosses),...Object.values(raidTactics)].flatMap(bosses=>bosses.flatMap(b=>b.roles.flatMap(r=>r.tip)));
 assert.equal(new Set(tips).size,tips.length);
});
test('a boss is found with its rare suffix, and unknown bosses and wings give nothing',()=>{
 assert.equal(bossTactic('Azshir the Sleepless (Rare)')?.boss,'Azshir the Sleepless');
 assert.deepEqual(bossTactic('Herod').roles.map(r=>r.role),['Tank','Healer','Melee DPS','Ranged DPS']);
 assert.equal(bossTactic('Kormok (Quest)')?.boss,'Kormok');assert.equal(bossTactic('Postmaster Malown (Summoned)')?.boss,'Postmaster Malown');
 assert.equal(bossTactic('Hogger'),null);assert.equal(wingTactics('drowned-city'),null);assert.equal(bossTactic('Geilhast')?.boss,'Gelihast');assert.equal(wingTactics(null),null);
});
test('a wing page lists only its own trash and no page mixes the wings',()=>{
 assert.equal(wingTactics('sm-library').wing,'Library');
 assert.equal(wingTactics('sm-library').trash[0].name,'Scarlet Chaplain');
 assert.equal(wingTactics('sm-armory').trash[0].name,'Scarlet Protector');
 assert.equal(wingTactics('scarlet-monastery'),null);assert.equal(wingTactics('stratholme'),null);
 assert.ok(wingTactics('stratholme-living').trash.some(x=>x.name==='Crimson Priest'));
 assert.ok(!wingTactics('stratholme-undead').trash.some(x=>x.name.startsWith('Crimson')));
 assert.equal(wingTactics('zulfarrak').trash[0].name,'Sandfury Witch Doctor');
});
test('stat guides rank stats and cover every gear slot in three languages',()=>{
 for(const [key,g] of Object.entries(statPriority)){assert.ok(complete(g.summary)&&complete(g.caveat),key);for(const r of g.ranks)assert.ok(complete(r.stat)&&complete(r.why)&&(!r.target||complete(r.target)));for(const s of g.slots)assert.ok(complete(s.slot)&&complete(s.want)&&complete(s.why))}
 assert.equal(statPriority['druid:cat'].ranks[0].stat[1],'Weapon DPS');
 assert.equal(statPriority['druid:bear'].ranks[0].stat[1],'Armor');
});
test('rotations are complete in three languages and levels match the saved druid abilities',()=>{
 const druid=JSON.parse(readFileSync(new URL('../src/data/class-workshop-druid.json',import.meta.url))),level=new Map(druid.abilities.map(a=>[a.name,a.level]));
 for(const [key,g] of Object.entries(rotations)){assert.ok(complete(g.summary)&&complete(g.caveat)&&g.tips.every(complete),key);
  for(const list of g.lists){assert.ok(complete(list.title)&&list.steps.length);for(const x of list.steps){assert.ok(complete(x.title)&&complete(x.when),key);if(x.level&&level.has(x.spell))assert.equal(x.level,level.get(x.spell),x.spell)}}}
});
test('every specialization with a stat guide has a rotation, and the reverse',()=>{
 assert.deepEqual(Object.keys(rotations).sort(),Object.keys(statPriority).sort());
 const specs={druid:['balance','cat','bear','restoration'],mage:['arcane','fire','frost'],rogue:['assassination','combat','subtlety'],warrior:['arms','fury','protection'],hunter:['beast-mastery','marksmanship','survival'],shaman:['elemental','enhancement','restoration'],paladin:['holy','protection','retribution'],priest:['discipline','holy','shadow'],warlock:['affliction','demonology','destruction']};
 assert.deepEqual(Object.keys(rotations).sort(),Object.entries(specs).flatMap(([c,list])=>list.map(s=>c+':'+s)).sort());
});
test('druid guides only name spells a druid has',()=>{
 const druid=JSON.parse(readFileSync(new URL('../src/data/class-workshop-druid.json',import.meta.url))),known=new Set([...druid.abilities,...druid.talents].map(x=>x.name));
 for(const key of ['druid:balance','druid:restoration'])for(const l of rotations[key].lists)for(const x of l.steps)if(x.spell)assert.ok(known.has(x.spell),x.spell);
});
test('a boss shared by the wings is kept on a wing page, and the other wings are not',()=>{
 const guide={status:'published',guides:[{slug:'maraudon',name:'Maraudon',payload:{bosses:[{name:'Noxxion',wing:'Orange'},{name:'Celebras the Cursed',wing:'Shared'},{name:'Landslide',wing:'Earth Song Falls'}]}}]};
 assert.deepEqual(scopeWingGuide(guide,wingDefinition('maraudon-foulspore')).guides[0].payload.bosses.map(b=>b.name),['Noxxion','Celebras the Cursed']);
 assert.equal(dungeonSlug('Stormwind Stockade'),'stockade');
});
test('every Hyjal Summit boss has role advice, mechanics and loot, and other raids get none of it',()=>{
 const bosses=raidTactics['hyjal-summit'].map(b=>b.boss);assert.equal(bosses.length,13);
 assert.deepEqual(raidMechanicsBySlug['hyjal-summit'].map(b=>b.boss),bosses);
 assert.deepEqual(new Set(raidLoot['hyjal-summit'].map(x=>x.boss)),new Set(bosses));
 for(const b of raidTactics['hyjal-summit']){assert.equal(b.roles.length,4,b.boss);for(const r of b.roles)assert.ok(complete(r.tip),b.boss)}
 for(const b of raidMechanicsBySlug['hyjal-summit']){assert.ok(complete(b.section)&&complete(b.summary)&&b.mechanics.length>3,b.boss);for(const m of b.mechanics)assert.ok(complete(m.tip),m.name)}
 assert.equal(raidBossTactic('barrow-deeps','The Wild King'),null);assert.equal(raidMechanics('barrow-deeps','The Wild King'),null);
});
test('raid loot names an item page wherever the archive has one',()=>{
 const loot=raidLoot['hyjal-summit'];assert.deepEqual([...new Set(loot.filter(x=>!x.id).map(x=>x.name))].sort(),['Twisted Bough of the World Tree','Undying Leaf']);
 for(const x of loot)if(x.id)assert.ok(Number.isInteger(x.id)&&Number(x.itemLevel)>=60,x.name);
 assert.equal(loot.filter(x=>x.rare).length,13);
 const ids=new Map();for(const x of loot)if(x.id){assert.equal(ids.get(x.id)??x.name,x.name);ids.set(x.id,x.name)}
});
test('rotations split into two columns: opening and several targets left, the main list right, nothing lost',()=>{
 for(const [key,g] of Object.entries(rotations)){const {side,main}=splitLists(g.lists);
  assert.ok(side.length&&main.length,key);assert.deepEqual(new Set([...side,...main]),new Set(g.lists));assert.equal(side.length+main.length,g.lists.length,key);
  for(const l of main)assert.ok(!['Opening','Several targets'].includes(l.title[1]),key);
  const single=g.lists.find(l=>l.title[1]==='Single target');if(single)assert.equal(main[0],single,key)}
});
