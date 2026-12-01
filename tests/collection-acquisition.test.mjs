import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeAcquisitionItem,vendorPurchase,createAcquisitionService} from '../scripts/collection-acquisition.mjs';
test('item level and sell value never become level requirement or vendor purchase price',()=>{
 const item=normalizeAcquisitionItem({data:{id:269671,name:'Swift Empyrean Galestrider',itemLevel:60,sellPrice:2000000}});
 assert.equal(item.requiredLevel,null);assert.deepEqual(item.sources,[]);assert.equal(item.binding,null);
});
test('vendor inventory must contain the exact item ID and preserve unknown prices',()=>{
 const data={id:5,name:'Genn Fairweather',zone:'Zephras Isle',x:null,y:'10',sells:[{itemId:269671,name:'Swift Empyrean Galestrider',price:2000000,stack:1,seenInForever:true}]};
 assert.equal(vendorPurchase({data},269672),null);
 const source=vendorPurchase({data},269671);assert.equal(source.priceCopper,2000000);assert.equal(source.x,null);assert.equal(source.y,null);assert.equal(source.seenInForever,true);
 assert.equal(vendorPurchase({data:{...data,sells:[{itemId:269671,price:null}]}},269671).priceCopper,null);
});
test('acquisition joins documented endpoints by item ID without credentials in output',async()=>{
 const paths=[];const handle=createAcquisitionService({env:{FOREVERDB_API_KEY:'private-test-key'},fetchImpl:async u=>{
  paths.push(u.pathname);let data;
  if(u.pathname==='/api/v1/items/269671')data={id:269671,name:'Swift Empyrean Galestrider',requiredLevel:60,binding:'Binds when picked up',newInForever:true};
  else if(u.pathname==='/api/v1/vendors')data=[{id:101,name:'Genn Fairweather',zone:'Zephras Isle'}];
  else if(u.pathname==='/api/v1/vendors/101')data={id:101,name:'Genn Fairweather',zone:'Zephras Isle',sells:[{itemId:269671,price:2000000}]};
  else throw Error('Unexpected endpoint');return {ok:true,json:async()=>({data})};
 }});
 const result=await handle({action:'detail',itemId:269671});assert.equal(result.item.sources[0].name,'Genn Fairweather');assert.equal(result.item.requiredLevel,60);assert.equal(JSON.stringify(result).includes('private-test-key'),false);assert.deepEqual(paths,['/api/v1/items/269671','/api/v1/vendors','/api/v1/vendors/101']);
});
test('acquisition does not label missing sources as unobtainable or scan every vendor',async()=>{
 const handle=createAcquisitionService({env:{FOREVERDB_API_KEY:'test'},fetchImpl:async()=>({ok:true,json:async()=>({data:{id:10,name:'An item'}})})});
 const result=await handle({action:'detail',itemId:10});assert.equal(result.inspectedVendors,0);assert.equal(result.item.sources.length,0);assert.match(result.message,/does not prove/);
});
test('partial inventory rows do not fabricate a purchase match',()=>{
 assert.equal(vendorPurchase({data:{id:5,name:'A vendor',sells:[null,{itemId:5,price:10}]}},6),null);
});
