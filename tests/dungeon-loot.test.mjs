import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeFullLoot,normalizeDungeonItem} from '../scripts/dungeon-loot.mjs';
test('normalizes full boss and trash loot without fabricating evidence',()=>{const raw={data:{bosses:[{id:1,name:'Boss',loot:[{itemId:42,name:'Blade',quality:'Rare',slot:'One-Hand',classes:null,source:'seen in WoW Forever',chance:12.5,kills:40}]}],trashLoot:[{itemId:43,name:'Dust',source:'Classic data'}]},meta:{build:'test',client:'private'}};
 const x=normalizeFullLoot(raw);assert.equal(x.bosses[0].loot[0].observed,true);assert.equal(x.bosses[0].loot[0].chance,12.5);assert.equal(x.trash[0].observed,false);assert.equal(x.trash[0].chance,null);assert.equal(x.trashProvided,true);assert.equal(x.build,'test');assert.ok(!JSON.stringify(x).includes('private'));});
test('missing arrays remain unavailable, not zero confirmed drops',()=>{const x=normalizeFullLoot({data:{bosses:[{name:'Boss'}]}});assert.equal(x.bosses[0].lootProvided,false);assert.equal(x.trashProvided,false);assert.equal(normalizeDungeonItem({name:'unknown'}),null);});

test('normalizes boss items, safe icons, nested chances and explicit linked quests',()=>{const x=normalizeFullLoot({data:{bosses:[{name:'B',items:[{itemId:1,name:'A',icon:'inv_sword_01',dropChance:{percent:5,kills:100},source:'Seen in WoW Forever (observed)'}]}],dungeonQuests:[{questId:7,name:'Q',level:18}]}});assert.equal(x.bosses[0].loot[0].chance,5);assert.equal(x.bosses[0].loot[0].kills,100);assert.equal(x.bosses[0].loot[0].observed,true);assert.match(x.bosses[0].loot[0].icon,/inv_sword_01/);assert.equal(x.quests[0].id,7);assert.equal(normalizeDungeonItem({itemId:1,name:'A',icon:'javascript:alert(1)'}).icon,'');assert.equal(normalizeFullLoot({}).questsProvided,false);});

test('preserves nested boss loot and notable items for any instance, including raids',()=>{const x=normalizeFullLoot({data:{bosses:[{creature:{id:1,name:'Raid boss'},items:[{item:{id:7,name:'Sword',quality:{name:'Epic'},slot:{name:'One-Hand'},itemLevel:60}}]}],trashLoot:[{itemId:8}],notableLoot:[{itemId:9,name:'Notable'}]}});assert.equal(x.bosses[0].loot[0].quality,'Epic');assert.equal(x.bosses[0].loot[0].itemLevel,60);assert.equal(x.trash[0].itemId,8);assert.equal(x.notable[0].itemId,9)});
test('provider encounter ID remains separate from the creature ID',()=>{
 const x=normalizeFullLoot({data:{bosses:[{encounterId:585,name:'Boss',loot:[{itemId:42,name:'Item'}]}]}});
 assert.equal(x.bosses[0].encounterId,585);assert.equal(x.bosses[0].id,null);assert.equal(x.bosses[0].loot[0].itemId,42);
});
