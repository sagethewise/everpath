import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {matchRecipeQuests,standaloneProfessionQuests} from '../src/lib/recipe-quest-references.mjs';
import {sanitizeArchivedRecipe} from '../scripts/recipe-archive-service.mjs';
const row=(id,name,recipes=[])=>({id,name,recipes});
const a=row(10,'Horde quest',[{spellId:42,name:'Elixir'}]),b=row(11,'Candidate only'),c=row(12,'Wrong ID',[{spellId:41,name:'Elixir'}]),d=row(13,'Wrong name',[{spellId:42,name:'Potion'}]);
test('recipe learning uses exact ID and name; profession candidate alone never teaches a recipe',()=>{
 assert.deepEqual(matchRecipeQuests([a,b,c,d],42,' elixir '),[a]);
 assert.deepEqual(standaloneProfessionQuests([a,b,c,d]),[b]);
});
test('source faction groups survive normalization and quest identity is not an NPC identity',()=>{
 const r=sanitizeArchivedRecipe({recipe:{spellId:42,name:'Elixir',learnedFrom:{sources:{quests:{horde:[{questId:10,npcId:999,quest:{name:'Horde quest'},seenInForever:true}],alliance:[{questId:10,quest:{name:'Horde quest'}}]},vendors:{neutral:[{name:'Vendor',npcId:44}]}}}}});
 const quests=r.sources.filter(x=>x.type==='quest');
 assert.equal(quests.length,2);
 assert.deepEqual(new Set(quests.map(x=>x.faction)),new Set(['Horde','Alliance']));
 assert.ok(quests.every(x=>x.id===10));assert.equal(quests[0].seenInForever,true);
 assert.equal(r.sources.find(x=>x.type==='vendor').faction,'Neutral');
});
test('profession is a reference catalogue; one compact wishlist action and no empty lookup diagnostic',()=>{
 const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
 const page=read('views/Professions.tsx'),recipe=read('components/RecipeCard.tsx'),learning=read('components/ForeverDbRecipe.tsx');
 assert.doesNotMatch(page,/JourneyQuestPanel/);
 assert.match(page,/ProfessionQuestReferences/);
 assert.match(recipe,/className="ep-recipe-wishlist"/);
 assert.match(recipe,/aria-pressed=\{isSaved\}/);
 assert.doesNotMatch(recipe,/className="ep-collect-inline"/);
 assert.match(learning,/matchRecipeQuests/);
 assert.match(learning,/Quest sources/);
 assert.doesNotMatch(learning,/No matching ForeverDB spell ID/);
 assert.match(learning,/if\(!hasSources&&!busy&&!error&&!differs\)return null/);
});
