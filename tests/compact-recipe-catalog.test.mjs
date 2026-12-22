import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {packRecipeCatalog,unpackRecipeCatalog} from '../scripts/compact-recipe-catalog.mjs';
import {aggregateRealMaterials,canPlanReal} from '../src/lib/real-crafting.mjs';
test('all imported recipes, metadata and reagent fields round trip exactly',()=>{
 const original=JSON.parse(readFileSync(new URL('../src/data/blizzard-recipes.json',import.meta.url),'utf8'));
 const packed=packRecipeCatalog(original),restored=unpackRecipeCatalog(packed);
 assert.deepEqual(restored,original);
 assert.ok(JSON.stringify(packed).length<JSON.stringify(original).length);
 const plan=original.recipes.filter(canPlanReal).map((r,i)=>({recipeId:r.id,quantity:i%7+1}));
 assert.deepEqual(aggregateRealMaterials(plan,restored.recipes),aggregateRealMaterials(plan,original.recipes));
});
test('unreviewed source fields fail closed rather than silently lose data',()=>{
 assert.throws(()=>packRecipeCatalog({recipes:[{unknown:true}]}),/Unreviewed recipe fields/);
});
