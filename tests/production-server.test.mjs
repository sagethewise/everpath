import test from 'node:test';import assert from 'node:assert/strict';
import {createServerHandler,trustedOrigin} from '../scripts/server-handler.mjs';
import {createServerRoutes} from '../scripts/server-routes.mjs';
import {createForeverFetch} from '../scripts/forever-budget.mjs';
import {createGatheringService} from '../scripts/gathering-atlas.mjs';
const origin='https://everpath.zindangunlukleri.com';
const request=(route,body={},options={})=>new Request(`${origin}/__everpath/${route}`,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...options.headers},body:JSON.stringify(body),...options});
const logger={error:()=>{}};
test('production health exposes configuration flags and version without returning credentials',async()=>{
 const service=createServerHandler({env:{VERCEL:'1',FOREVERDB_API_KEY:'secret-key',BLIZZARD_CLIENT_ID:'private-id',BLIZZARD_CLIENT_SECRET:'private-secret'},createRoutes:()=>{throw Error('Should not create source clients')},logger});
 const response=await service(new Request(`${origin}/__everpath/health`));const body=await response.json();assert.equal(response.status,200);assert.deepEqual(body.configured,{blizzard:true,foreverdb:true});assert.equal(body.version,'2.12.0');assert.doesNotMatch(JSON.stringify(body),/secret-key|private-id|private-secret/);
});
test('same-origin HTTPS source requests work on the custom domain and Vercel preview URLs',async()=>{
 const seen=[],service=createServerHandler({createRoutes:()=>new Map([['zone-npcs',body=>{seen.push(body);return {records:[]}}]]),logger});
 assert.equal((await service(request('zone-npcs',{zone:'Teldrassil'}))).status,200);
 const preview='https://everpath-test-team.vercel.app';assert.equal((await service(new Request(`${preview}/api/everpath?route=zone-npcs`,{method:'POST',headers:{Origin:preview,'Content-Type':'application/json'},body:'{"zone":"Durotar"}'}))).status,200);assert.equal(seen.length,2);
});
test('cross-origin, missing-origin, insecure hosts and unsupported methods fail before any source request',async()=>{
 let n=0;const service=createServerHandler({createRoutes:()=>{n++;return new Map()},logger});
 assert.equal((await service(new Request(`${origin}/__everpath/zone-npcs`))).status,405);
 assert.equal((await service(new Request(`${origin}/__everpath/zone-npcs`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}))).status,403);
 assert.equal((await service(request('zone-npcs',{}, {headers:{Origin:'https://other.example','Content-Type':'application/json'}}))).status,403);
 assert.equal(trustedOrigin(new Request('http://public.example/__everpath/zone-npcs',{headers:{Origin:'http://public.example'}})),false);
 assert.equal(trustedOrigin(new Request('http://127.0.0.1:5173/__everpath/zone-npcs',{headers:{Origin:'http://127.0.0.1:5173'}})),true);assert.equal(n,0);
});
test('unknown routes, invalid JSON, non-object bodies, wrong media and oversized byte streams are rejected',async()=>{
 let n=0;const service=createServerHandler({createRoutes:()=>{n++;return new Map()},logger});
 assert.equal((await service(request('../../items'))).status,404);
 assert.equal((await service(request('zone-npcs',[],{}))).status,400);
 assert.equal((await service(request('zone-npcs',{}, {headers:{Origin:origin,'Content-Type':'text/plain'}}))).status,415);
 const invalid=new Request(`${origin}/__everpath/zone-npcs`,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'not json'});assert.equal((await service(invalid)).status,400);
 assert.equal((await service(request('zone-npcs',{zone:'é'.repeat(700)}))).status,413);assert.equal(n,0);
});
test('real route registry keeps catalogs and no-key gathering/trainer/instance references usable without upstream calls',async()=>{
 const routes=createServerRoutes({env:{},fetchImpl:()=>{throw Error('Unexpected network request')}});for(const name of ['quest-catalogue','item-catalogue','spell-catalogue','profession-recipe-catalogue','instance-guide','instances','gathering','trainers','collection-catalog','collection-source','quest-detail'])assert.ok(routes.has(name),name);
 const service=createServerHandler({env:{},createRoutes:()=>routes,logger});
 const catalog=await (await service(request('collection-catalog',{kind:'mount'}))).json();assert.equal(catalog.configured,false);assert.equal(catalog.entries.length,75);
 const pet=await (await service(request('collection-source',{kind:'pet',id:46}))).json();assert.equal(pet.name,'White Kitten');assert.equal(pet.reference.contacts.length,2);
 assert.equal((await service(request('gathering',{profession:'herbalism',zone:'Teldrassil'}))).status,200);
 assert.equal((await service(request('instances',{}))).status,200);assert.equal((await service(request('trainers',{zone:'Teldrassil'}))).status,200);
 assert.equal((await service(request('quest-detail',{id:1}))).status,503);
});
test('source failures produce safe statuses without exposing upstream tokens or raw response details',async()=>{
 const service=createServerHandler({createRoutes:()=>new Map([['zone-npcs',()=>{throw Error('Upstream private-token failed')}],['vendor',()=>{throw Error('ForeverDB HTTP 429')}],['quest-detail',()=>{throw Error('FOREVERDB_API_KEY missing')}]]),logger});
 const response=await service(request('zone-npcs'));assert.equal(response.status,502);assert.doesNotMatch(await response.text(),/private-token/);
 const limited=await service(request('vendor'));assert.equal(limited.status,429);assert.equal(limited.headers.get('Retry-After'),'60');assert.equal((await service(request('quest-detail'))).status,503);
});
test('regional response cache is reused by a fresh function instance and cache keys do not contain API secrets',async()=>{
 const stored=new Map(),keys=[],sharedCache={get:async key=>{keys.push(key);return stored.get(key)},set:async(key,value)=>{keys.push(key);stored.set(key,value)}};let n=0;
 const options={sharedCache,fetchImpl:async()=>{n++;return Response.json({data:{id:1}})}};
 const url='https://foreverdb.net/api/v1/items/1',init={headers:{'X-API-Key':'private-secret'}};
 await createForeverFetch(options)(url,init);await createForeverFetch(options)(url,init);assert.equal(n,1);assert.equal(keys.some(key=>key.includes('private-secret')),false);assert.doesNotMatch(JSON.stringify([...stored.values()]),/private-secret/);
});
test('provider cooldown propagates to another warm instance via regional cache',async()=>{
 const stored=new Map(),sharedCache={get:async key=>stored.get(key),set:async(key,value)=>stored.set(key,value)};let n=0;
 const options={sharedCache,fetchImpl:async()=>{n++;return new Response('{}',{status:402})}};
 await createForeverFetch(options)('https://foreverdb.net/api/v1/items/1');assert.equal((await createForeverFetch(options)('https://foreverdb.net/api/v1/vendors/2')).status,429);assert.equal(n,1);
});
test('an approved website key is not rejected for having a different developer ID; explicit identity checks still work',async()=>{
 const fetchImpl=async()=>({ok:true,json:async()=>({meta:{client:'approved-owner'},data:{nodes:[],zones:[]}})});
 await createGatheringService({env:{FOREVERDB_API_KEY:'secret'},fetchImpl})('mining','Teldrassil');
 await assert.rejects(createGatheringService({env:{FOREVERDB_API_KEY:'secret',FOREVERDB_DEVELOPER_ID:'expected-owner'},fetchImpl})('mining','Teldrassil'),/identity|mismatch/);
});
test('catalogue relationship and NPC routes pass production allowlist',async()=>{
 const seen=[],routes=['item-catalogue-detail','quest-catalogue-detail','npc-catalogue','npc-catalogue-detail'];
 const service=createServerHandler({createRoutes:()=>new Map(routes.map(r=>[r,body=>{seen.push([r,body]);return {source:'supabase-archive'}}])),logger});
 for(const r of routes)assert.equal((await service(request(r,{id:785,links:true}))).status,200);
 assert.equal(seen.length,4);
});
test('instance access read route accepts same-origin exact slug',async()=>{
 const used=[];const service=createServerHandler({createRoutes:()=>new Map([['instance-access',body=>{used.push(body);return {source:'supabase-archive',slug:body.slug,rows:[]}}]]),logger});
 const result=await service(request('instance-access',{slug:'dire-maul-west'}));
 assert.equal(result.status,200);assert.equal((await result.json()).slug,'dire-maul-west');assert.deepEqual(used,[{slug:'dire-maul-west'}]);
});
