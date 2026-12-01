/** Synthetic records for tests only; never imported by the application. */
export const quest={id:900001,name:'Test journey',level:10,requiredLevel:7,side:'alliance',zone:{n:'Teldrassil'},source:'Synthetic test fixture',starts:{id:900002,type:'npc',name:'Test Vendor',location:{zone:'Teldrassil',uiMapId:1438,x:58.7,y:44.3},source:'Synthetic test fixture'},ends:{id:900010,type:'npc',name:'Test Receiver',location:{zone:'Darkshore',x:45,y:50},source:'Synthetic test fixture'},chain:{previous:[{questId:900011,name:'Test earlier quest',relation:'Complete first',source:'Synthetic test fixture'},{questId:900012,name:'Test alternative',relation:'Chain link',source:'Synthetic test fixture'}],next:[{questId:900013,name:'Test next chapter',relation:'Offered after',source:'Synthetic test fixture'}],questLine:{name:'Test story',part:2,of:3}}};
export const vendor={id:900002,name:'Test Vendor',title:'Trade Supplies',zone:'Teldrassil',x:58.7,y:44.3,reputationFaction:{id:69,name:'Test Reputation'},source:'Synthetic test fixture',sells:Array.from({length:35},(_,i)=>({itemId:910000+i,name:`Test vendor item ${i+1}`,price:i===0?0:250,pricePerItem:i===0?0:50,stack:5,limited:i===0,limitedStockCount:i===0?2:null,costs:i===1?[{currency:{id:99,name:"Merchant's Favor"},amount:4}]:[],seenInForever:false}))};
export const profession={name:'Tailoring',recipeCount:101,trainers:[{id:900003,name:'Test Tailoring Trainer',zone:'Teldrassil',x:55,y:45}],ranks:[{name:'Apprentice',minSkill:0,skillCap:75,requiredLevel:5}],recipes:[{spellId:2963,name:'Bolt of Linen Cloth',skill:{orange:1},learnedFrom:{sources:[{type:'trainer',id:900003,zone:'Teldrassil',price:10,source:'Synthetic test fixture'}]}},{spellId:999999,name:'Unrelated trainer recipe',learnedFrom:{sources:[{type:'trainer',id:888888,price:500}]}}]};
export const gathering={
 herbalism:{nodes:[{name:'Test Herb',item:{id:2447,name:'Peacebloom'},skill:1}],zones:[{name:'Teldrassil',nodes:[{name:'Test Herb',spawnPoints:4}]}],bestZones:[{fromSkill:1,toSkill:100,zones:['Teldrassil','Darkshore']}]},
 mining:{nodes:[{name:'Test Vein',item:{id:2770,name:'Copper Ore'},skill:1}],zones:[{name:'Teldrassil',nodes:[{name:'Test Vein',spawnPoints:2}]}],bestZones:[{fromSkill:1,toSkill:100,zones:['Teldrassil']}]},
 skinning:{zones:[{name:'Teldrassil',levels:[5,10],skill:50,beasts:[{id:900020,name:'Test Forest Beast',levels:[8,10],skill:50,spawns:6,gives:[{item:{id:2318,name:'Light Leather'},quantity:1}]}]}],bestZones:[{fromSkill:1,toSkill:100,zones:['Teldrassil']}]},
 fishing:{zones:[{name:'Teldrassil',skill:1,noEscapeSkill:25,loot:[{item:{id:6291,name:'Test Fish'},quantity:1}],pools:[{name:'Test Fishing Pool',gives:[{item:{id:6291,name:'Test Fish'},quantity:2}]}]}],pools:['Unassociated Global Pool'],bestZones:[{fromSkill:1,toSkill:100,zones:['Teldrassil']}]}
};
export const dungeon={id:900004,name:'Test Dungeon',type:'dungeon',zone:'Teldrassil',levels:[13,20],groupSize:5,entrance:{zone:'Teldrassil',x:35,y:50},bosses:[{id:900005,name:'Test Boss'}],notableLoot:[{item:{id:900006,name:'Test Loot'},quantity:1}],source:'Synthetic test fixture'};
export const favor={currency:{name:"Merchant's Favor"},waylaidCrates:[{id:900030,name:'Test Waylaid Crate',requiredLevel:5,favor:20,bundles:[{item:{id:2589,name:'Linen Cloth'},quantity:10}],source:'Synthetic test fixture'}],vendors:[{npc:{id:900002,type:'npc',name:'Test Vendor',zone:'Teldrassil'},sells:[{itemId:900031,name:'Test Favor Supply',favor:5,reputationRank:'Friendly'}]}]};
export const ok=data=>({ok:true,json:async()=>data});
export function fixtureFetch(input){const u=new URL(input),p=u.pathname.replace('/api/v1/','');
 if(p.startsWith('quests/')){const requested=Number(p.split('/')[1]);return Promise.resolve(ok({data:requested===quest.id?quest:{...quest,id:requested,name:requested===900013?'Test next chapter':'Test linked quest',chain:{previous:[],next:[]}}}))}
 if(p==='quests')return Promise.resolve(ok({data:[quest],meta:{total:1}}));
 if(p==='vendors')return Promise.resolve(ok({data:[vendor],meta:{total:1}}));
 if(p.startsWith('vendors/'))return Promise.resolve(ok({data:vendor}));
 if(p.startsWith('professions/'))return Promise.resolve(ok({data:p.endsWith('tailoring')?profession:{trainers:[],recipes:[],ranks:[]},meta:{total:p.endsWith('tailoring')?2:0}}));
 if(p.startsWith('gathering/'))return Promise.resolve(ok({data:gathering[p.split('/')[1]],meta:{build:'TEST FIXTURE'}}));
 if(p==='dungeons')return Promise.resolve(ok({data:[dungeon],meta:{total:1}}));
 if(p.startsWith('dungeons/'))return Promise.resolve(ok({data:dungeon}));
 if(p.startsWith('items/'))return Promise.resolve(ok({data:{id:Number(p.split('/')[1]),name:'Test item details',requiredLevel:5,binding:'Binds when picked up',sellPrice:100,disenchant:{materials:[{id:10940,name:'Test Dust',quantity:2}],source:'Synthetic test fixture'}}}));
 if(p==='merchants-favor')return Promise.resolve(ok({data:favor}));
 if(p==='changes-seen'){const kind=u.searchParams.get('kind'),entityId=kind==='vendor'?vendor.id:kind==='trainer'?900003:kind==='quest'?quest.id:2447;return Promise.resolve(ok({data:[{id:555,kind,entityId,field:'Test price',before:300,after:250,verified:true,source:'Synthetic test fixture'}],meta:{total:1}}))}
 throw Error(`Unmocked fixture route: ${p}`);
}
