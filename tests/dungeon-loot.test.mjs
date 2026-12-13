import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeFullLoot,normalizeDungeonItem} from '../scripts/dungeon-loot.mjs';
test('normalizes full boss and trash loot without fabricating evidence',()=>{const raw={data:{bosses:[{id:1,name:'Boss',loot:[{itemId:42,name:'Blade',quality:'Rare',slot:'One-Hand',classes:null,source:'seen in WoW Forever',chance:12.5,kills:40}]}],trashLoot:[{itemId:43,name:'Dust',source:'Classic data'}]},meta:{build:'test',client:'private'}};
 const x=normalizeFullLoot(raw);assert.equal(x.bosses[0].loot[0].observed,true);assert.equal(x.bosses[0].loot[0].chance,12.5);assert.equal(x.trash[0].observed,false);assert.equal(x.trash[0].chance,null);assert.equal(x.trashProvided,true);assert.equal(x.build,'test');assert.ok(!JSON.stringify(x).includes('private'));});
test('missing arrays remain unavailable, not zero confirmed drops',()=>{const x=normalizeFullLoot({data:{bosses:[{name:'Boss'}]}});assert.equal(x.bosses[0].lootProvided,false);assert.equal(x.trashProvided,false);assert.equal(normalizeDungeonItem({name:'unknown'}),null);});
