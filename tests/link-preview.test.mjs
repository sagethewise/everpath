import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import ts from 'typescript';
import {createLinkPreviews} from '../scripts/link-preview.mjs';
import {createRecordPages} from '../scripts/record-pages.mjs';
const {previewTarget,placeCard,loadPreview,hasFacts}=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(readFileSync(new URL('../src/lib/link-preview.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64'));
const armor={id:9469,name:"Gahz'rilla Scale Armor",icon:'https://foreverdb.net/icons/132628.webp',quality:'Rare',subclass:'Mail',inventoryType:'Chest',itemLevel:48,requiredLevel:43,bonding:'Binds when picked up',armor:290,damage:null,speed:null,stats:[{stat:'Stamina',value:10}],effects:[],sellPrice:14696};
const answers=over=>async(name,body)=>{const v=over[name];if(v instanceof Error)throw v;return typeof v==='function'?v(body):v??null};
test('item card keeps useful facts and drops the empty ones',async()=>{
 const v=await createLinkPreviews({rpc:answers({everpath_read_provider_payload:b=>b.p_path==='items/9469'?{data:armor}:null})})('items',9469);
 assert.deepEqual(v,{name:armor.name,icon:armor.icon,quality:'Rare',slot:'Chest',type:'Mail',itemLevel:48,requiredLevel:43,binding:'Binds when picked up',armor:290,stats:[{name:'Stamina',value:10}]});
});
test('quest card names who starts it and works without the full record',async()=>{
 const quest={id:2991,name:"Nekrum's Medallion",zone:'Thousand Needles',side:'Alliance',level:47,requiredLevel:40};
 const full={quest:{id:2991,name:quest.name,starts:[{name:'Thadius Grimshade',zone:'Blasted Lands'}],objectives:[{name:"Nekrum's Medallion",count:1}],rewards:[]}};
 const rich=await createLinkPreviews({rpc:answers({everpath_quest_catalogue_detail:{quest},everpath_read_quest:full})})('quests',2991);
 assert.deepEqual(rich.start,{name:'Thadius Grimshade',zone:'Blasted Lands'});assert.deepEqual(rich.objectives,[{name:"Nekrum's Medallion"}]);assert.ok(!('rewards' in rich));
 const plain=await createLinkPreviews({rpc:answers({everpath_quest_catalogue_detail:{quest},everpath_read_quest:Error('down')})})('quests',2991);
 assert.equal(plain.level,47);assert.ok(!('start' in plain));
});
test('previews are cached at the edge, kept out of search and never cached on failure',async()=>{
 const pages=rpc=>createRecordPages({rpc,template:'',logger:{error(){}}}),get=(p,q)=>p(new Request('https://everpath.test/api/everpath?page=preview&'+q));
 const good=pages(answers({everpath_read_workshop_record:{data:{id:116,name:'Frostbolt',castTimeMs:1500,description:'A bolt.'}}}));
 const r=await get(good,'kind=spells&id=116');assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/s-maxage=604800/);assert.equal(r.headers.get('x-robots-tag'),'noindex');assert.equal((await r.json()).castTimeMs,1500);
 for(const q of ['kind=spells&id=7','kind=npcs&id=1','kind=items&id=abc','kind=toString&id=1'])assert.equal((await get(good,q)).status,404,q);
 const down=await get(pages(async()=>{throw Error('down')}),'kind=items&id=5');assert.equal(down.status,503);assert.equal(down.headers.get('cache-control'),'no-store');
});
test('only item, quest and spell links of this site get a card',()=>{
 const at=h=>previewTarget(h,'https://everpath.test')?.key??null;
 assert.equal(at('/spells/116?class=mage'),'spells/116');assert.equal(at('https://everpath.test/items/25'),'items/25');
 for(const h of ['https://foreverdb.net/items/25','/item-catalogue','/items/25/x','/items/0','mailto:a@b.c'])assert.equal(at(h),null,h);
});
test('the card stays inside the window',()=>{
 const view={width:1000,height:600},card={width:300,height:200};
 assert.deepEqual(placeCard({left:20,top:100,right:80,bottom:120},card,view),{left:20,top:128});
 assert.deepEqual(placeCard({left:900,top:500,right:990,bottom:520},card,view),{left:692,top:292});
 assert.equal(placeCard({left:0,top:100,right:9,bottom:500},{width:300,height:560},view).top,32);
});
test('one request per record; a failed one can be retried, an empty card is not shown',async()=>{
 let calls=0;const ok=async()=>{calls++;return Response.json({name:'A',level:5})};
 await Promise.all([loadPreview('quests/1',ok),loadPreview('quests/1',ok)]);assert.equal(calls,1);
 await assert.rejects(loadPreview('quests/2',async()=>new Response('',{status:503})));assert.equal((await loadPreview('quests/2',ok)).name,'A');
 assert.equal(await loadPreview('quests/3',async()=>new Response('null',{status:404})),null);assert.equal(hasFacts({name:'A',icon:'x'}),false);
});
test('the preview address has its own rewrite',()=>{
 const {rewrites}=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
 assert.ok(rewrites.some(r=>r.source.startsWith('/previews/:kind(items|quests|spells)/')&&r.destination==='/api/everpath?page=preview&kind=:kind&id=:id'));
});
test('the item page gets every fact: requirements, sell price and unconfirmed data',async()=>{
 const {itemFacts}=await import('../scripts/link-preview.mjs');
 const v=itemFacts({...armor,classes:['Druid'],requiredSkill:{skill:200,profession:'engineering',skillLineId:202},requiredFaction:{id:509,name:'The League of Arathor',standing:6,standingName:'Honored'},dataFromBuild:71346});
 assert.deepEqual(v.classes,['Druid']);assert.deepEqual(v.skill,{profession:'engineering',rank:200});assert.deepEqual(v.faction,{name:'The League of Arathor',standing:'Honored'});assert.equal(v.sellPrice,14696);assert.equal(v.unconfirmed,true);
 const {createItemCatalogueService}=await import('../scripts/item-catalogue-service.mjs');
 const rpc=answers({everpath_item_catalogue_detail:{source:'supabase-archive',item:{id:9469,name:armor.name},recipes:[],quests:[],spells:[],creatures:[]},everpath_read_provider_payload:{data:armor}});
 const r=await createItemCatalogueService({rpc}).detail({id:9469});assert.equal(r.facts.armor,290);
 const page=await createRecordPages({rpc,template:'<title></title><main></main></body>',logger:{error(){}}})(new Request('https://everpath.test/api/everpath?page=items&id=9469'));
 assert.match(await page.text(),/<h2>Stats<\/h2><ul><li>290 armor<\/li><li>\+10 Stamina<\/li>/);
});
test('the quest page gets givers, turn-in places and objectives, without inventing names',async()=>{
 const {questFacts}=await import('../scripts/link-preview.mjs');
 const quest={id:323,name:'Proving Your Worth'},sven={id:311,type:'npc',name:'Sven Yorgen',zone:'Duskwood',instance:'',coordinates:{x:7.9,y:34.1}};
 const v=questFacts(quest,{quest:{...quest,starts:[sven],ends:[{id:257750,type:'npc',name:'Npc #257750',zone:'Deadwind Pass',coordinates:{x:1,y:2}}],objectives:[{name:'Skeletal Raider',count:15,countSource:'Classic data (CMaNGOS), not confirmed in Forever'},{name:'Medallion',count:1}]}});
 assert.deepEqual(v.starts,[{id:311,type:'npc',name:'Sven Yorgen',place:{zone:'Duskwood',instance:null,x:7.9,y:34.1}}]);assert.equal(v.ends[0].name,'');
 assert.deepEqual(v.objectives,[{name:'Skeletal Raider',count:15,classic:true},{name:'Medallion'}]);
 assert.equal(questFacts(quest,{quest:{...quest,name:'Another quest',starts:[sven]}}),null);assert.equal(questFacts(quest,null),null);
});
