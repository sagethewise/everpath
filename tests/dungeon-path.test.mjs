import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dungeonPath,dungeonRoute} from '../src/lib/dungeon-path.mjs';
import {normalizeAtlasHash} from '../src/lib/atlas-route.mjs';
import {npcPlace} from '../src/lib/npc-place.mjs';
import {createItemCatalogueService} from '../scripts/item-catalogue-service.mjs';
test('dungeon names, slugs and wings lead to their own page',()=>{
 for(const [name,path] of [['Deadmines','/dungeons/deadmines'],['The Deadmines','/dungeons/deadmines'],["Zul'Farrak",'/dungeons/zulfarrak'],['Sunken Temple','/dungeons/sunken-temple'],["Temple of Atal'Hakkar",'/dungeons/sunken-temple'],['sm-library','/dungeons/sm-library'],['Scarlet Monastery','/dungeons/scarlet-monastery'],['Blackrock Spire','/dungeons/blackrock-spire']])assert.equal(dungeonPath(name),path);
 assert.equal(dungeonPath('deadmines','bosses'),'/dungeons/deadmines?tab=bosses');
 assert.equal(dungeonPath('Nowhere'),'/dungeons?instance=Nowhere');
 assert.equal(dungeonRoute('/dungeons/deadmines'),'deadmines');assert.equal(dungeonRoute('/dungeons'),null);assert.equal(dungeonRoute('/dungeons/a/b'),null);
});
test('older dungeon links move to the new address',()=>{
 assert.equal(normalizeAtlasHash('#/dungeons?instance=zulfarrak'),'#/dungeons/zulfarrak');
 assert.equal(normalizeAtlasHash('#/dungeons?npc=5'),'#/dungeons?npc=5');
});
const at=(zone,x,y,instance=null)=>({zone,instance,x,y});
test('an NPC place prefers the wanted zone and known coordinates',()=>{
 assert.deepEqual(npcPlace({locations:[at('Westfall',1,2),at('Azshara',null,null),at('Azshara',45.3,90.8)]},'azshara'),at('Azshara',45.3,90.8));
 assert.equal(npcPlace(null),null);assert.equal(npcPlace({locations:[]}),null);
});
test('item detail says where each vendor stands, and opens without it',async()=>{
 const rpc=down=>async(name,b)=>name==='everpath_item_catalogue_detail'?{source:'supabase-archive',item:{id:25},recipes:[],quests:[],spells:[],creatures:[{id:'9',name:'Wolf'}]}
  :name==='everpath_recipe_item_sources'?{source:'supabase-archive',item:{id:25,name:'Worn Shortsword'},sources:[{kind:'vendor',name:'Brammold Deepmine',zone:'Alterac Mountains',evidence:'vendor_listing',source_id:'252000'}]}
  :name==='everpath_npc_catalogue_detail'&&!down&&b.p_id===252000?{source:'supabase-archive',npc:{id:252000,name:'Brammold Deepmine',locations:[at('Alterac Mountains',15.9,68.7)]}}:Promise.reject(Error('down'));
 const found=await createItemCatalogueService({rpc:rpc(false)}).detail({id:25});
 assert.deepEqual(found.sources[0].place,at('Alterac Mountains',15.9,68.7));assert.equal(found.creatures[0].place,null);
 assert.equal((await createItemCatalogueService({rpc:rpc(true)}).detail({id:25})).sources[0].place,null);
});
test('item and quest pages never send people to the bare dungeon list',()=>{
 for(const file of ['src/components/ItemSources.tsx','src/components/ArchiveRelationshipPanel.tsx','src/components/MaterialLeads.tsx','src/views/ItemCatalogue.tsx','scripts/record-pages.mjs'])assert.doesNotMatch(readFileSync(new URL('../'+file,import.meta.url),'utf8'),/dungeons\?/,file);
});
test('search results open the record or its place, not the dungeon list',()=>{
 assert.doesNotMatch(readFileSync(new URL('../src/components/SiteSearch.tsx',import.meta.url),'utf8'),/dungeons\?/);
});
test('the Nekrum guide keeps the Sacred Mallet optional and the Gahz\'rilla guide explains the climb',()=>{
 const guide=readFileSync(new URL('../src/data/quest-preparation.ts',import.meta.url),'utf8'),[mallet,nekrum]=guide.split('quests:[2991]');
 assert.match(mallet,/north gate/);assert.match(nekrum,/You do not need the Sacred Mallet/);assert.doesNotMatch(nekrum,/itemId:9241/);assert.match(nekrum,/optional:\{questId:2770/);
});
