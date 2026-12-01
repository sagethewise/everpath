import test from 'node:test';
import assert from 'node:assert/strict';
import {createAuctionIndex,searchAuctionIndex,detailAuctionIndex,normalizeAuction} from '../scripts/auction-explorer.mjs';
test('buyout auction shows correct unit and total in copper',()=>{
 const x=normalizeAuction({id:1,item:{id:2447},buyout:40000,quantity:20});
 assert.equal(x.unitCopper,2000);assert.equal(x.totalCopper,40000);assert.equal(x.bidCopper,null);
});
test('bid only auction is listed but not given an invented buyout',()=>{
 const x=normalizeAuction({id:2,item:{id:2589},bid:20000,quantity:10});
 assert.equal(x.unitCopper,null);assert.equal(x.totalCopper,null);assert.equal(x.bidCopper,20000);
});
test('items with buyout sort before bid only items',()=>{
 const ix=createAuctionIndex([{id:1,item:{id:12},quantity:2,bid:100},{id:2,item:{id:11},quantity:4,buyout:2000}]);
 const out=searchAuctionIndex(ix,{sort:'price'});assert.deepEqual(out.items.map(x=>x.id),[11,12]);
 assert.equal(out.items[1].lowestUnitCopper,null);assert.equal(out.items[1].bidOnlyCount,1);
});
test('detail shows mixed buyout and bid offers independently',()=>{
 const ix=createAuctionIndex([{id:3,item:{id:11},quantity:2,bid:200},{id:4,item:{id:11},quantity:2,buyout:600}]);
 const d=detailAuctionIndex(ix,11);assert.equal(d.item.buyoutCount,1);assert.equal(d.item.bidOnlyCount,1);
 assert.equal(d.offers[0].unitCopper,300);assert.equal(d.offers[1].bidCopper,200);
});
