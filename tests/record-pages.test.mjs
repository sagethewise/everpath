import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRecordPages} from '../scripts/record-pages.mjs';
import {pageDocument} from '../scripts/page-documents-plugin.mjs';
const template=pageDocument(readFileSync(new URL('../index.html',import.meta.url),'utf8'),null);
const item=(over={})=>({source:'supabase-archive',item:{id:2840,name:'Copper <Bar>',quality:'Common',category:'Trade Goods',subclass:'Metal & Stone',itemLevel:10,requiredLevel:0},recipes:[],recipeCount:0,quests:[],spells:[],creatures:[],...over});
const chain={previous:[],next:[{id:13,name:'Part two',relation:'Next quest'}]};
const site=rpc=>{const pages=createRecordPages({rpc,template,logger:{error(){}}});return async query=>{const r=await pages(new Request('https://everpath.test/api/everpath?'+query));return {status:r.status,cache:r.headers.get('cache-control'),html:await r.text()}}};
test('item page serves its own title, text, links and data, escaped',async()=>{
 const get=site(async()=>item({quests:[{id:12,name:'</script><script>alert(1)</script>',zone:'Westfall'}]}));
 const {status,html,cache}=await get('page=items&id=2840');
 assert.equal(status,200);assert.match(cache,/s-maxage=604800/);
 assert.match(html,/<title>Copper &lt;Bar&gt; · WoW Forever item · Everpath<\/title><link rel="canonical" href="https:\/\/everpath\.zindangunlukleri\.com\/items\/2840"\/>/);
 assert.match(html,/<meta name="robots" content="index, follow/);assert.match(html,/<h1>Copper &lt;Bar&gt;<\/h1>/);assert.match(html,/href="\/quests\/12"/);
 assert.ok(!html.includes('<script>alert(1)'));
 const saved=JSON.parse(html.match(/<script type="application\/json" id="ep-record">([\s\S]*?)<\/script>/)[1]);
 assert.equal(saved.path,'/items/2840');assert.equal(saved.record.item.name,'Copper <Bar>');
});
test('an item with nothing beyond its name stays out of search',async()=>{
 const {status,html}=await site(async()=>item())('page=items&id=2840');
 assert.equal(status,200);assert.match(html,/<meta name="robots" content="noindex/);assert.ok(!html.includes('rel="canonical"'));
});
test('quest page adds quest givers and objectives, and still works without them',async()=>{
 const quest={source:'supabase-archive',quest:{id:12,name:'Militia',zone:'Westfall',side:'Alliance',level:12,requiredLevel:9,chain}};
 const full={quest:{id:12,name:'Militia',starts:[{id:234,name:'Gryan Stoutmantle',zone:'Westfall',coordinates:{x:56.3,y:47.5}}],ends:[],objectives:[{name:'Defias Trapper',count:15}],rewards:[],rewardChoices:[]}};
 const rich=await site(async name=>name==='everpath_read_quest'?full:quest)('page=quests&id=12');
 assert.match(rich.html,/Gryan Stoutmantle · <a href="[^"]+zone=Westfall[^"]+">Westfall<\/a> · 56\.3, 47\.5/);assert.match(rich.html,/Defias Trapper · ×15/);assert.match(rich.html,/href="\/quests\/13"/);
 const plain=await site(async name=>{if(name==='everpath_read_quest')throw Error('down');return quest})('page=quests&id=12');
 assert.equal(plain.status,200);assert.match(plain.html,/<h1>Militia<\/h1>/);
});
test('spell page uses the saved record and never the live provider',async()=>{
 const calls=[],{html}=await site(async(name,body)=>{calls.push([name,body]);return {data:{id:116,name:'Frostbolt',description:'A bolt of frost.',castTimeMs:1500}}})('page=spells&id=116');
 assert.deepEqual(calls,[['everpath_read_workshop_record',{p_kind:'spell',p_key:'116'}]]);assert.match(html,/A bolt of frost\./);assert.match(html,/1\.5 sec/);
});
test('missing records are 404 and an outage is an uncached 503',async()=>{
 const none=site(async()=>item({item:null}));
 for(const query of ['page=items&id=5','page=items&id=0','page=items&id=abc','page=constructor&id=1','page=pets&id=1'])assert.equal((await none(query)).status,404,query);
 const down=await site(async()=>{throw Error('down')})('page=items&id=5');
 assert.equal(down.status,503);assert.equal(down.cache,'no-store');assert.match(down.html,/noindex/);
});
test('quest sitemap walks every archive page once and is then reused',async()=>{
 let calls=0;const get=site(async(_,{p_after})=>{calls++;return p_after===0?{source:'supabase-archive',rows:[{id:12},{id:13}],nextAfter:13}:{source:'supabase-archive',rows:[{id:14}],nextAfter:null}});
 const {status,html}=await get('page=quest-sitemap');await get('page=quest-sitemap');
 assert.equal(status,200);assert.equal(calls,2);assert.deepEqual([...html.matchAll(/quests\/(\d+)</g)].map(m=>m[1]),['12','13','14']);
});
