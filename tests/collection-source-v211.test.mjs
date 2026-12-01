import test from 'node:test';
import assert from 'node:assert/strict';
import {collectionFields} from '../scripts/collection-fields.mjs';
import {normalizePet} from '../scripts/pet-normalize.mjs';
import {mountRecord} from '../scripts/import-mounts.mjs';
import {createCollectionService} from '../scripts/collection-source.mjs';
import {createAcquisitionService} from '../scripts/collection-acquisition.mjs';
import {createMountMediaService} from '../scripts/mount-media.mjs';
const ok=data=>({ok:true,json:async()=>data});
const env={BLIZZARD_CLIENT_ID:'id',BLIZZARD_CLIENT_SECRET:'private-test-secret',FOREVERDB_API_KEY:'private-fdb-key'};
const snapshots={pet:[{id:1,name:'Bird'}],mount:[{id:2,name:'Horse'}]};
test('Forever detail preserves explicit source type, teaching item and requirements instead of discarding them',()=>{
 const detail={id:1,name:'Bird',source:{type:'WORLD_EVENT',description:'An event reward'},location:{zone:{name:'Darkshore'}},teaching_item:{id:90},requirements:{level:5}};
 const f=collectionFields({id:1,name:'Bird'},detail);assert.equal(f.source,'WORLD_EVENT');assert.equal(f.zone,'Darkshore');assert.equal(f.itemId,90);assert.equal(f.requirements,'Level 5');
 assert.equal(normalizePet({id:1,name:'Bird'},detail,null).sourceType,'WORLD_EVENT');
 const mount=mountRecord({id:1,name:'Bird'},{...detail,faction:{name:'Alliance'}},null);assert.equal(mount.source,'WORLD_EVENT');assert.equal(mount.faction,'Alliance');assert.equal(mount.mountItemId,90);
});
test('wrong or missing entity IDs and names never supply acquisition facts',()=>{
 for(const detail of [{id:2,name:'Bird',item:{id:90}},{id:1,name:'Different',item:{id:90}},{name:'Bird',item:{id:90}}])assert.equal(collectionFields({id:1,name:'Bird'},detail),null);
});
test('catalog refresh accepts the full Forever index and new IDs, checks only a selected detail and caches upstream calls',async()=>{
 const calls=[];const service=createCollectionService({env,snapshots,fetchImpl:async input=>{const u=new URL(input);calls.push(u);if(u.pathname==='/token')return ok({access_token:'token',expires_in:3600});if(u.pathname==='/data/wow/mount/index')return ok({mounts:[{id:2,name:'Horse'},{id:3,name:'New Horse'},{id:3,name:'Duplicate'},{id:null,name:'Bad'}]});if(u.pathname==='/data/wow/mount/3')return ok({id:3,name:'New Horse',source:{type:'VENDOR'},item:{id:91}});throw Error('Unexpected network')}});
 const index=await service.catalog({kind:'mount'});assert.equal(index.entries.length,2);
 const result=await service.source({kind:'mount',id:3});assert.equal(result.itemId,91);assert.equal(result.itemLinkEvidence,'forever-api');assert.equal(result.fields.source,'VENDOR');
 await service.source({kind:'mount',id:3});assert.equal(calls.length,3);assert.ok(calls.filter(u=>u.pathname!='/token').every(u=>u.searchParams.get('namespace')==='static-forever-eu'));assert.equal(JSON.stringify(result).includes('private'),false);
});
test('missing keys keep the saved catalog; invalid IDs fail without an upstream request',async()=>{
 let n=0;const service=createCollectionService({env:{},snapshots,fetchImpl:()=>{n++;throw Error('Unexpected request')}});
 assert.equal((await service.catalog({kind:'mount'})).entries.length,1);assert.equal((await service.source({kind:'pet',id:1,checkItem:true})).configured,false);
 await assert.rejects(service.source({kind:'pet',id:999}),/Invalid/);await assert.rejects(service.source({kind:'hunter-pet',id:1}),/Invalid/);assert.equal(n,0);
});
test('published bridges require both catalog identity fields and do not become native API evidence',async()=>{
 const references={pets:[{id:1,name:'Wrong Bird',itemId:91}],mounts:[{id:2,name:'Horse',itemId:92,contacts:[]}]};
 const service=createCollectionService({env:{},snapshots,references});assert.equal((await service.source({kind:'pet',id:1})).itemId,null);
 const mount=await service.source({kind:'mount',id:2});assert.equal(mount.itemId,92);assert.equal(mount.itemLinkEvidence,'reference');
});
test('previously imported explicit source fields and item IDs remain useful without Blizzard credentials',async()=>{
 const service=createCollectionService({env:{},snapshots:{pet:[{id:1,name:'Bird',source:'World Event',sourceType:'WORLD_EVENT',itemId:90}],mount:[]},references:{pets:[],mounts:[]}});
 const result=await service.source({kind:'pet',id:1});assert.equal(result.fields.source,'World Event');assert.equal(result.fields.sourceType,'WORLD_EVENT');assert.equal(result.itemId,90);assert.equal(result.itemLinkEvidence,'forever-api');
});
test('item names only produce suggestions; selected candidates are validated and never promoted to a collection link',async()=>{
 const calls=[],acquisition=async body=>{calls.push(body);return body.action==='search'?{items:[{id:90,name:'Bird Cage'}]}:{item:{id:90,name:'Bird Cage',sources:[]},partial:false}};
 const service=createCollectionService({env:{FOREVERDB_API_KEY:'secret'},snapshots,acquisition,references:{pets:[],mounts:[]}});
 const initial=await service.source({kind:'pet',id:1,checkItem:true});assert.equal(initial.item,null);assert.equal(calls.length,1);
 const selected=await service.source({kind:'pet',id:1,checkItem:true,candidateItemId:90});assert.equal(selected.itemLinkEvidence,'user-selected-item');assert.equal(selected.item.id,90);
 await assert.rejects(service.source({kind:'pet',id:1,checkItem:true,candidateItemId:99}),/Invalid/);assert.equal(calls.some(c=>c.itemId===99),false);
});
test('pet vendor seeds use exact inventory IDs; both vendor locations survive independently and no broad scan occurs',async()=>{
 const paths=[];const acquisition=createAcquisitionService({env:{FOREVERDB_API_KEY:'secret'},fetchImpl:async input=>{const u=new URL(input);paths.push(u.pathname);const data=u.pathname.includes('/items/')?{id:8489,name:'Cat Carrier (White Kitten)'}:u.pathname.endsWith('/8666')?{id:8666,name:'Lil Timmy',zone:'Stormwind City',sells:[{itemId:8489,price:0,costs:[{currency:{name:'Favor'},amount:4}]}]}:{id:262471,name:'Xaphod Bizznox',zone:'Stonetalon Mountains',sells:[{itemId:8489,price:100}]};return ok({data})}});
 const result=await acquisition({action:'detail',itemId:8489},[{id:8666,name:'Lil Timmy',zone:'Stormwind City'},{id:262471,name:'Xaphod Bizznox',zone:'Stonetalon Mountains'}]);
 assert.equal(result.item.sources.length,2);assert.equal(result.item.sources[0].priceCopper,0);assert.equal(result.item.sources[0].costs[0].quantity,4);assert.equal(result.item.sources[1].zone,'Stonetalon Mountains');assert.equal(paths.length,3);
});
test('vendor seed zone mismatches are partial results, not false Atlas links',async()=>{
 const handle=createAcquisitionService({env:{FOREVERDB_API_KEY:'secret'},fetchImpl:async input=>ok({data:new URL(input).pathname.includes('/items/')?{id:90,name:'Item'}:{id:10,name:'Seller',zone:'Wrong zone',sells:[{itemId:90,price:1}]}})});
 const result=await handle({action:'detail',itemId:90},[{id:10,name:'Seller',zone:'Darkshore'}]);assert.deepEqual(result.item.sources,[]);assert.equal(result.partial,true);
});
test('a returned vendor with a different ID cannot supply an acquisition source',async()=>{
 const handle=createAcquisitionService({env:{FOREVERDB_API_KEY:'secret'},fetchImpl:async input=>ok({data:new URL(input).pathname.includes('/items/')?{id:90,name:'Item'}:{id:11,name:'Seller',zone:'Darkshore',sells:[{itemId:90,price:1}]}})});
 const result=await handle({action:'detail',itemId:90},[{id:10,name:'Seller',zone:'Darkshore'}]);assert.deepEqual(result.item.sources,[]);assert.equal(result.partial,true);
});
test('a refreshed index name takes precedence over stale metadata with the same entity ID',async()=>{
 const service=createCollectionService({env,snapshots:{pet:[],mount:[{id:2,name:'Old Horse',mountItemId:80}]},references:{pets:[],mounts:[]},fetchImpl:async input=>{const p=new URL(input).pathname;return ok(p==='/token'?{access_token:'token'}:p.endsWith('/index')?{mounts:[{id:2,name:'New Horse'}]}:{id:2,name:'New Horse',item:{id:90}})}});
 await service.catalog({kind:'mount'});const r=await service.source({kind:'mount',id:2});assert.equal(r.name,'New Horse');assert.equal(r.itemId,90);
});
test('wrong mount detail identities cannot supply a saved image or acquisition metadata',()=>{
 const r=mountRecord({id:1,name:'One'},{id:2,name:'Two',item:{id:90}}, {assets:[{key:'main',value:'https://example.com/two.jpg'}]});assert.equal(r.imageUrl,null);assert.equal(r.mountItemId,null);
});
test('mount image expansion requires a new ID from the verified Forever index',async()=>{
 let loaded=0;const service=createMountMediaService({env,mounts:[],loadCatalog:async()=>{loaded++;return {configured:true,entries:[{id:3,name:'New Horse'}]}},fetchImpl:async input=>{const u=new URL(input);return ok(u.pathname==='/token'?{access_token:'token'}:u.pathname.includes('/media/')?{assets:[{key:'main',value:'https://example.com/mount.jpg'}]}:{id:3,name:'New Horse',creature_displays:[{id:99}]})}});
 assert.equal((await service({ids:[3]})).images[0].imageUrl,'https://example.com/mount.jpg');assert.equal(loaded,1);await assert.rejects(service({ids:[777]}),/Invalid/);
});
