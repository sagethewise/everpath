import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import catalog from '../src/data/forever-instance-catalog.json' with {type:'json'};
import {scopeForeverJournal,instanceAtlasEntrances} from '../scripts/dungeon-journal-scope.mjs';
import {normalizeInstance,createWorldAtlasService} from '../scripts/world-atlas.mjs';
import {createInstanceCatalogueReader} from '../scripts/instance-catalogue-reader.mjs';
const rows=catalog.instances;
test('Forever journal uses exactly the 37 published Dungeon Diaries dungeons and three raids, not extra provider records',()=>{
 const output=scopeForeverJournal([{id:555,name:'Demon Fall Canyon',kind:'dungeon'},{id:556,name:'Naxxramas',kind:'dungeon'},{id:109,name:'Sunken Temple',kind:'dungeon',providerStatus:'classic'}],rows).instances;
 assert.equal(output.length,40);assert.equal(output.filter(x=>x.kind==='dungeon').length,37);
 assert.equal(new Set(output.map(r=>r.slug)).size,40);
 assert.equal(output.filter(r=>r.wingSlug).length,14);
 const temple=output.find(r=>r.slug==='sunken-temple');assert.equal(temple.id,109);assert.ok(temple.aliases.includes('Sunken Temple'));assert.equal(temple.gameScope,'forever');
 assert.ok(!output.some(r=>['Demon Fall Canyon','Naxxramas'].includes(r.name)));
});
test('actual plural entrance fields map both zones, not dungeon-interior positions',()=>{
 const row=normalizeInstance({id:34,name:'Stormwind Stockade',kind:'dungeon',entrances:[{zone:'Elwynn Forest',x:19.81,y:35.55},{zone:'Stormwind City',x:50.35,y:66.18},{zone:'Invalid',x:101,y:12},{zone:'Zero',x:0,y:0}],x:1,y:2});
 assert.equal(row.entrances.length,2);assert.deepEqual(row.coordinates,{x:19.81,y:35.55});
});
test('Atlas only returns valid entrance coordinates; duplicate wing approaches collapse, multi-entry raids remain',()=>{
 const pins=instanceAtlasEntrances([...rows,{name:'No location',slug:'no-location',entrances:[]},{name:'Invalid',slug:'invalid',entrances:[{zone:'Westfall',x:120,y:50}]}]);
 assert.equal(pins.length,33);assert.equal(pins.filter(r=>r.slug==='barrow-deeps').length,2);assert.equal(pins.filter(r=>r.slug==='scarlet-monastery').length,1);
 assert.ok(pins.every(p=>p.coordinates&&p.zone));assert.ok(!pins.some(p=>p.slug==='no-location'||p.slug==='invalid'));
});
test('existing interior maps are referenced only if present locally',()=>{const maps=rows.filter(r=>r.interiorMap);assert.equal(maps.length,4);assert.ok(maps.every(r=>existsSync(new URL('../public'+r.interiorMap,import.meta.url))))});
test('journal and atlas both read canonical DB catalogue without external provider lookup',async()=>{
 const svc=createWorldAtlasService({env:{},readCatalogue:async()=>rows,archiveReader:async()=>{throw Error('provider archive must not be called')},fetchImpl:()=>{throw Error('network must not be called')}});
 assert.equal((await svc.instances({journalCatalog:true})).instances.length,40);
 const atlas=await svc.instances({atlasCatalog:true});assert.equal(atlas.status,'supabase-snapshot');assert.equal(atlas.instances.length,33);
});
test('catalogue reader requests only Forever scope and rejects non-Forever payloads',async()=>{
 const env={NEXT_PUBLIC_SUPABASE_URL:'https://sabqnocmojsvqchufplj.supabase.co',NEXT_PUBLIC_SUPABASE_ANON_KEY:'test'};
 const reader=createInstanceCatalogueReader({env,fetchImpl:async url=>{assert.equal(url.searchParams.get('game_scope'),'eq.forever');return Response.json([{slug:'s',payload:{slug:'s',name:'Unpublished',kind:'raid',gameScope:'classic'}}])}});
 assert.equal(await reader(),null);
});
test('every canonical entrance has a first-party map asset and reviewed Hall location wins over raw provider location',()=>{
 assert.ok(rows.every(r=>r.entrances.every(e=>existsSync(new URL('../public'+e.mapPath,import.meta.url)))));
 const hall=scopeForeverJournal([{id:3065,name:'The Hall of Thanes',kind:'dungeon',zone:'Ironforge',coordinates:{x:77.1,y:51.3},entrances:[{zone:'Ironforge',x:77.1,y:51.3}]}],rows).instances.find(r=>r.slug==='hall-of-thanes');
 assert.deepEqual(hall.coordinates,{x:43.5,y:52});assert.equal(hall.entrances[0].scope,'approximate');
});
