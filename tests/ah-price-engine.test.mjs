import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeOffers,estimatePurchase,parseItemList,recipeMaterials,formatMoney,parseArgs} from '../scripts/ah-price-engine.mjs';

test('regular buyout is whole lot, not per item',()=>{
 const offers=normalizeOffers([{id:1,item:{id:100},quantity:5,buyout:1000,time_left:'LONG'}]);
 assert.equal(offers[0].unitCopper,200);
 const estimate=estimatePurchase(offers,2);
 assert.equal(estimate.estimatedCostCopper,1000);
 assert.equal(estimate.overbuyQuantity,3);
});
test('commodity unit price supports partial quantities',()=>{
 const offers=normalizeOffers([{id:2,item:{id:100},quantity:10,unit_price:100}],{commodity:true});
 const estimate=estimatePurchase(offers,3);
 assert.equal(estimate.estimatedCostCopper,300);
 assert.equal(estimate.overbuyQuantity,0);
});
test('ignore bid only, invalid and unsafe listings',()=>{
 assert.equal(normalizeOffers([{item:{id:100},quantity:1,bid:100},{item:{id:100},quantity:2,buyout:0}]).length,0);
 assert.equal(estimatePurchase([],2).covered,false);
});
test('parse item and recipe materials',()=>{
 assert.deepEqual(parseItemList('2:3,2:2'),[{itemId:2,quantity:5,name:null}]);
 const data={recipes:[{id:42,name:'Test',status:'received',materialsStatus:'complete',reagents:[{itemId:10,name:'Herb',quantity:2}]}]};
 assert.deepEqual(recipeMaterials(data,42,3).items,[{itemId:10,name:'Herb',quantity:6}]);
 assert.throws(()=>parseItemList('2:-1'));
});
test('args and copper format',()=>{
 assert.equal(parseArgs(['--house-id','113','--items','4:2']).houseId,113);
 assert.equal(formatMoney(10203),'1g 2s 3c');
});
