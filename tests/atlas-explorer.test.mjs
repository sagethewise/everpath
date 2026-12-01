import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {hasAtlasCoordinates,validateJournal,mergeJournal} from '../src/lib/atlas-model.mjs';
const entry={id:'quest-id:456',kind:'quest',name:'The Balance of Nature',zone:'Teldrassil',note:'Meet at the tree.',status:'planned'};
const file=entries=>({format:'everpath-field-journal',version:1,entries});
test('coordinates cannot cross zones or coerce missing values into pins',()=>{
 assert.equal(hasAtlasCoordinates({zone:'Teldrassil',x:0,y:100},'Teldrassil'),true);
 for(const value of [null,undefined,'58.7',NaN,Infinity,-1,101])assert.equal(hasAtlasCoordinates({zone:'Teldrassil',x:value,y:44.3},'Teldrassil'),false);
 assert.equal(hasAtlasCoordinates({zone:'Durotar',x:58.7,y:44.3},'Teldrassil'),false);
});
test('journal import keeps plain data only and rejects invalid or oversized input',()=>{
 assert.deepEqual(validateJournal(file([{...entry,href:'javascript:alert(1)',x:30}])),[entry]);
 for(const raw of [null,{entries:[entry]},file([{...entry,status:'unknown'}]),file([entry,entry]),file([{...entry,note:'x'.repeat(2001)}]),file(Array(501).fill(entry))])assert.throws(()=>validateJournal(raw));
});
test('journal merge never overwrites existing personal notes and preserves order',()=>{
 const other={...entry,id:'zone:Durotar',kind:'zone',name:'Durotar',zone:'Durotar'};
 const result=mergeJournal([entry],validateJournal(file([{...entry,note:'Older imported note'},other])));
 assert.deepEqual(result,[entry,other]);
 assert.equal(entry.note,'Meet at the tree.');
});
test('every shipped quest point has its own local zone artwork and valid coordinates',()=>{
 const data=JSON.parse(readFileSync(new URL('../public/atlas/quest-starters-v2311.json',import.meta.url)));
 for(const point of data.points){
  const map=data.maps.find(m=>m.id===point.mapId);assert.ok(map,`Missing map ${point.mapId}`);
  assert.ok(existsSync(new URL(`../public${map.imagePath}`,import.meta.url)));
  assert.equal(hasAtlasCoordinates({zone:point.mapName,x:point.x,y:point.y},map.name),true);
 }
});
