import {test} from 'node:test';import assert from 'node:assert/strict';import {normalizeGathering,createGatheringService} from '../scripts/gathering-atlas.mjs';
test('skill, resource and zone extraction preserves unknown values',()=>{const r=normalizeGathering({meta:{client:'dev-0200',build:'1.60'},data:{herbs:[{name:'Peacebloom',requiredSkill:1,zones:['Elwynn Forest']}],bestZones:[{zone:'Elwynn Forest',count:15}],skillRanges:[{minSkill:1,maxSkill:50,bestZones:['Elwynn Forest']}]}},'herbalism');assert.equal(r.resources[0].skill,1);assert.equal(r.zones[0].name,'Elwynn Forest');assert.equal(r.ranges[0].zones[0],'Elwynn Forest');});
test('no fictional coordinates',()=>{const d=normalizeGathering({data:{zones:[{zone:'Some Zone',spawnCount:23}]}},'mining');assert.equal(d.zones[0].count,23);assert.equal('x'in d.zones[0],false);});
test('reject unsupported professions without network calls',async()=>{let calls=0;const svc=createGatheringService({env:{FOREVERDB_API_KEY:'test'},fetchImpl:()=>{calls++}});await assert.rejects(()=>svc('alchemy'),/Unsupported/);assert.equal(calls,0);});
test('client identity is checked and key is not exposed',async()=>{const svc=createGatheringService({env:{FOREVERDB_API_KEY:'private'},fetchImpl:async(url,options)=>{assert.match(url,/foreverdb\.net\/api\/v1\/gathering\/herbalism/);assert.equal(options.headers['X-API-Key'],'private');return {ok:true,json:async()=>({meta:{client:'dev-0200'},data:{herbs:[{name:'Silverleaf',skill:1}]}})}}});const r=await svc('herbalism');assert.equal(r.resources[0].name,'Silverleaf');assert.equal(JSON.stringify(r).includes('private'),false);});
test('nullable skills remain unknown instead of throwing or becoming skill zero',()=>{
 const result=normalizeGathering({data:{herbs:[{name:'Unknown herb',skill:null}],zones:[{zone:'Feralas',nodes:null}]}},'herbalism');
 assert.equal(result.resources[0].skill,null);
 assert.equal(result.zones[0].count,null);
});
test('observed zone.nodes schema preserves resource membership and exact item identity',()=>{
 const raw={data:{nodes:[{name:'Copper Vein',objectIds:[1731],item:{id:2770,name:'Copper Ore'},skill:1},{name:'Tin Vein',objectIds:[1732],item:{id:2771,name:'Tin Ore'},skill:65}],zones:[{mapId:1411,name:'Durotar',nodes:[{name:'Copper Vein',spawnPoints:12}]},{mapId:1438,name:'Teldrassil',nodes:[{name:'Tin Vein',spawnPoints:2}]}],bestZones:[{fromSkill:1,toSkill:65,zones:['Durotar']}]}};
 const scoped=normalizeGathering(raw,'mining','Durotar');
 assert.equal(scoped.resources.length,1);assert.equal(scoped.resources[0].id,2770);assert.deepEqual(scoped.resources[0].zones,['Durotar']);assert.equal(scoped.resources[0].zoneCounts[0].count,12);assert.equal(scoped.ranges[0].min,1);
 assert.equal(normalizeGathering(raw,'mining','Elwynn Forest').resources.length,0);
 assert.equal('x' in scoped.resources[0],false);
});
test('unassociated global nodes are never assigned to the requested zone',()=>{
 const response=normalizeGathering({data:{nodes:[{name:'Peacebloom',item:{id:2447},skill:1}],zones:[]}},'herbalism','Durotar');assert.equal(response.resources.length,0);
});
test('no-key gathering serves a labelled partial reference without network access',async()=>{
 const get=createGatheringService({env:{},fetchImpl:()=>{throw Error('Unexpected network')}});
 const result=await get('herbalism','Teldrassil');assert.equal(result.status,'saved-reference');assert.equal(result.resources.length,4);assert.equal(result.resources.find(r=>r.name==='Peacebloom').zoneCounts.find(z=>z.zone==='Teldrassil').count,46);
 assert.equal((await get('herbalism','Unlisted Zone')).resources.length,0);assert.ok((await get('mining','Durotar')).resources.some(r=>r.name==='Copper Vein'));
});
test('partial arrays preserve distinct node variants sharing a material ID',()=>{
 const result=normalizeGathering({data:{nodes:[null,{name:'Small Thorium Vein',item:{id:10620},skill:245},{name:'Rich Thorium Vein',item:{id:10620},skill:275}],zones:[null,{name:'Winterspring',nodes:[null,{name:'Small Thorium Vein',spawnPoints:3},{name:'Rich Thorium Vein',spawnPoints:4}]}],bestZones:[null]}},'mining','Winterspring');
 assert.equal(result.resources.length,2);assert.deepEqual(result.resources.map(r=>r.skill),[245,275]);assert.deepEqual(result.resources.map(r=>r.id),[10620,10620]);
});

test('saved herb reference includes labelled search areas and additional zones',async()=>{const get=createGatheringService({env:{}});const r=await get('herbalism','The Barrens',1413);assert.equal(r.resources.length,10);assert.ok(r.resources.some(n=>n.name==='Briarthorn'&&n.positions.some(p=>p.positionKind==='search-area')));assert.equal(r.resources.find(n=>n.name==='Peacebloom').positions[0].x,53.8);assert.equal((await get('herbalism','Elwynn Forest')).resources.length,3);});
test('API failure and empty response fall back to saved herbs',async()=>{for(const fetchImpl of [async()=>({ok:false,status:429}),async()=>({ok:true,json:async()=>({data:{nodes:[],zones:[]}})})]){const get=createGatheringService({env:{FOREVERDB_API_KEY:'test'},fetchImpl});const r=await get('herbalism','Durotar',1411);assert.equal(r.resources.length,4);assert.equal(r.status,'saved-reference');assert.ok(r.resources.every(n=>n.positions.length>0));}});
test('live coordinates take precedence and counts remain unchanged',async()=>{const get=createGatheringService({env:{FOREVERDB_API_KEY:'test'},fetchImpl:async()=>({ok:true,json:async()=>({data:{nodes:[{name:'Peacebloom',skill:1,item:{id:2447}}],zones:[{name:'Durotar',mapId:1411,nodes:[{name:'Peacebloom',spawnPoints:99,positions:[{x:12,y:34}]}]}]}})})});const r=await get('herbalism','Durotar',1411);const p=r.resources.find(n=>n.name==='Peacebloom');assert.equal(p.positions.length,1);assert.equal(p.positions[0].positionKind,'source-position');assert.equal(p.zoneCounts[0].count,99);assert.equal(r.resources.length,4);});

import herbReference from '../src/data/gathering-reference.json' with {type:'json'};
test('herbalism reference has unique region names, valid resources and no herb-as-zone records',()=>{const {nodes,zones}=herbReference.data;const names=new Set(nodes.map(n=>n.name));assert.equal(new Set(zones.map(z=>z.name)).size,zones.length);for(const zone of zones){assert.ok(!names.has(zone.name),zone.name);assert.ok(zone.nodes.length>0||['city','battleground','unknown'].includes(zone.coverage),zone.name);for(const node of zone.nodes){assert.ok(names.has(node.name),node.name);for(const p of node.positions??[]){assert.ok(p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100);assert.equal(p.kind,'search-area');assert.match(p.source,/^https:\/\//)}}}});
test('Ashenvale fallback has nine herbs and 27 zone-scoped reference positions',async()=>{const get=createGatheringService({env:{}});const result=await get('herbalism','Ashenvale',1440);assert.equal(result.resources.length,9);assert.equal(result.resources.reduce((n,r)=>n+r.positions.length,0),27);assert.ok(result.resources.every(r=>r.positions.every(p=>p.zone==='Ashenvale'&&p.positionKind==='search-area')));});

test('all 51 local maps have explicit coverage; mapped rows have valid coordinates, listed rows do not invent them',async()=>{const get=createGatheringService({env:{}});const {zones}=herbReference.data;assert.equal(zones.length,51);for(const z of zones){const result=await get('herbalism',z.name,z.mapId??null);assert.equal(result.referenceCoverage,z.coverage);assert.equal(result.resources.length,z.nodes.length);const count=result.resources.reduce((sum,r)=>sum+r.positions.length,0);assert.equal(count>0,z.coverage==='mapped',z.name);assert.ok(result.resources.every(r=>r.positions.every(p=>p.zone===z.name)),z.name)}});

import miningReference from '../src/data/gathering-mining-reference.json' with {type:'json'};
import skinningReference from '../src/data/gathering-skinning-reference.json' with {type:'json'};
import fishingReference from '../src/data/gathering-fishing-reference.json' with {type:'json'};
test('all gathering professions retain explicit coverage for every registered local map',async()=>{const get=createGatheringService({env:{}});for(const [slug,ref] of [['mining',miningReference],['skinning',skinningReference],['fishing',fishingReference]]){assert.deepEqual(ref.data.zones.map(z=>z.name).sort(),herbReference.data.zones.map(z=>z.name).sort());for(const z of ref.data.zones){const r=await get(slug,z.name,z.mapId??null);assert.equal(r.referenceCoverage,z.coverage);assert.equal(r.resources.some(n=>n.positions.length>0),z.coverage==='mapped',slug+': '+z.name);assert.ok(r.resources.every(n=>n.positions.every(p=>p.zone===z.name&&p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100)));}}});
test('Ashenvale has mining, skinning and fishing data without API access',async()=>{const get=createGatheringService({env:{}});const m=await get('mining','Ashenvale',1440);assert.ok(m.resources.find(r=>r.name==='Copper Vein').positions.length);const s=await get('skinning','Ashenvale',1440);assert.ok(s.resources.find(r=>r.name==='Wild Buck').positions.length);const f=await get('fishing','Ashenvale',1440);assert.equal(f.zones.find(z=>z.name==='Ashenvale').minSkill,55);assert.equal(f.zones.find(z=>z.name==='Ashenvale').noEscapeSkill,150);assert.ok(f.resources.some(r=>r.name==='Raw Sagefish'));});
test('offline and failed upstream gathering lookups preserve references for all professions',async()=>{const get=createGatheringService({env:{FOREVERDB_API_KEY:'test'},fetchImpl:async()=>({ok:false,status:429})});for(const slug of ['mining','skinning','fishing']){const r=await get(slug,'Ashenvale',1440);assert.equal(r.status,'saved-reference');assert.ok(r.resources.length>0);}});

test('live fishing zone metadata survives empty resource list without inventing pins',async()=>{
 const get=createGatheringService({env:{FOREVERDB_API_KEY:'test'},fetchImpl:async()=>({ok:true,json:async()=>({data:{zones:[{name:'Ashenvale',mapId:1440,minSkill:60,noEscapeSkill:160,spotsSeenInForever:5}]}})})});
 const r=await get('fishing','Ashenvale',1440);
 const z=r.zones.find(z=>z.name==='Ashenvale');
 assert.equal(z.minSkill,60);assert.equal(z.noEscapeSkill,160);assert.equal(z.observedSpots,5);
 assert.ok(r.resources.some(v=>v.name==='Raw Sagefish'));
 assert.equal(r.resources.flatMap(v=>v.positions).filter(p=>p.positionKind==='source-position').length,0);
 assert.equal(r.resources.flatMap(v=>v.positions).filter(p=>p.positionKind==='search-area').length,3);
});

test('Ashenvale fishing access references and named pool do not imply verified spawn positions',async()=>{
 const get=createGatheringService({env:{}});const r=await get('fishing','Ashenvale',1440);
 assert.equal(r.referenceCoverage,'mapped');
 for(const name of ['Mystral Lake','Lake Falathim','The Zoram Strand']){
  const row=r.resources.find(v=>v.name===name);assert.ok(row);assert.equal(row.positions.length,1);assert.equal(row.positions[0].positionKind,'search-area');
 }
 const pool=r.resources.find(v=>v.name==='Sagefish School');assert.ok(pool);assert.equal(pool.positions.length,0);
});

test('fishing pool loot retains material IDs and does not fabricate spawn coordinates',()=>{
 const r=normalizeGathering({data:{zones:[{name:'Ashenvale',pools:[{name:'Example School',loot:[{id:21071,name:'Raw Sagefish'}]}]}]}},'fishing','Ashenvale');
 const pool=r.resources.find(v=>v.name==='Example School');
 assert.ok(pool);assert.equal(pool.products[0].id,21071);assert.equal(pool.positions.length,0);
 assert.equal(r.zones[0].pools[0].products[0].id,21071);
});
test('explicit client mismatch cannot be masked by saved gathering fallback',async()=>{
 const get=createGatheringService({env:{FOREVERDB_API_KEY:'test',FOREVERDB_DEVELOPER_ID:'expected'},fetchImpl:async()=>({ok:true,json:async()=>({meta:{client:'different'},data:{zones:[]}})})});
 await assert.rejects(()=>get('fishing','Ashenvale'),/mismatch/);
});
