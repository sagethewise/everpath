import test from 'node:test';
import assert from 'node:assert/strict';
import {createRecipeAtlasService} from '../scripts/recipe-atlas-service.mjs';
import {createArchivedRecipeService} from '../scripts/recipe-archive-service.mjs';
import {recipeAtlasHref,readRecipeSourceId} from '../src/lib/recipe-atlas-links.mjs';
const source={kind:'vendor',id:1347,name:'Alexandra Bolero',zone:'Stormwind City'};
const match={...source,index:0,x:53.4,y:81.9,evidence:'provider_vendor',observed:true};
test('matches exact identity, zone and coordinate range only',async()=>{
 const calls=[];const svc=createRecipeAtlasService({rpc:async(fn,args)=>{calls.push([fn,args]);return {source:'supabase-archive',matches:[match,{...match,id:99},{...match,zone:'Darnassus'},{...match,name:'Different'},{...match,x:101},{...match,evidence:'unknown'}]}}});
 const result=await svc({sources:[source]});assert.deepEqual(result.matches,[match]);assert.equal(calls[0][0],'everpath_resolve_recipe_atlas_sources');
 await assert.rejects(svc({sources:[{...source,id:-1}]}),/Invalid/);assert.equal(calls.length,1);
});
test('recipe sources link to saved targets without changing observation or currency evidence',async()=>{
 const svc=createArchivedRecipeService({rpc:async(fn)=>fn==='everpath_read_recipe_record'?{source:'supabase-archive',recipe:{spellId:1,name:'Test',learnedFrom:{sources:{vendors:{alliance:[{npcId:1347,name:source.name,zone:source.zone,price:0,costs:[{name:'Merchant Favor',amount:30}],seenInForever:false}]}}}}}:{source:'supabase-archive',matches:[match]}});
 const row=(await svc({slug:'tailoring',spellId:1,name:'Test'})).recipe.sources[0];assert.equal(row.atlasTargets.length,1);assert.equal(row.seenInForever,false);assert.equal(row.costs[0].amount,30);
 const href=recipeAtlasHref(row.atlasTargets[0]);const params=new URLSearchParams(href.split('?')[1]);assert.equal(params.get('zone'),source.zone);assert.deepEqual(readRecipeSourceId(params.get('id')),{kind:'vendor',id:1347});assert.equal(readRecipeSourceId('recipe-source:vendor:-1'),null);
});
test('quest target uses the existing quest ID route',()=>{const href=recipeAtlasHref({kind:'quest',id:1578,name:'Supplying the Front',zone:'Ironforge'});assert.equal(new URLSearchParams(href.split('?')[1]).get('id'),'quest-id:1578')});
