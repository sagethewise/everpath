import test from 'node:test';import assert from 'node:assert/strict';
import {createAuctionIndex,normalizeAuction,searchAuctionIndex,detailAuctionIndex,toMoney,createAuctionExplorerService} from '../scripts/auction-explorer.mjs';
test('normal buyout is for full lot; bid only is not directly purchasable',()=>{
 const a=normalizeAuction({id:10,item:{id:2447},quantity:20,buyout:10000,time_left:'LONG'});
 assert.equal(a.unitCopper,500);assert.equal(a.totalCopper,10000);
 assert.equal(normalizeAuction({id:11,item:{id:2447},quantity:10,bid:1000}).unitCopper,null);
});
test('commodities use unit price and regular offers are sorted by unit estimate',()=>{
 const index=createAuctionIndex([{id:1,item:{id:2447},quantity:10,buyout:1500}],[{id:2,item:{id:2447},quantity:8,unit_price:100}]);
 const x=index.get(2447);assert.equal(x.totalQuantity,18);assert.equal(x.lowestUnitCopper,100);assert.equal(x.offers[0].commodity,true);
});
test('filters, pagination, detail and money',()=>{
 const ix=createAuctionIndex([{id:1,item:{id:3},quantity:3,buyout:300},{id:2,item:{id:4},quantity:5,buyout:1000}],[],new Map([[3,'Peacebloom'],[4,'Silverleaf']]));
 assert.equal(searchAuctionIndex(ix,{q:'peace'}).total,1);assert.equal(searchAuctionIndex(ix,{q:'4'}).items[0].id,4);
 assert.equal(detailAuctionIndex(ix,3,1).offers.length,1);assert.deepEqual(toMoney(10203),{copper:10203,g:1,s:2,c:3});
});
test('Blizzard house allowlist, no raw listings on client and no secret leakage',async()=>{
 const requests=[];const fetchImpl=async(url)=>{requests.push(String(url));
  if(String(url).includes('/token'))return {ok:true,json:async()=>({access_token:'secret',expires_in:3600})};
  if(String(url).endsWith('/commodities?namespace=dynamic-forever-eu&locale=en_GB'))return {ok:false,status:404};
  if(String(url).includes('/auctions/113?'))return {ok:true,json:async()=>({name:'A test house',auctions:[{id:77,item:{id:2447},quantity:2,buyout:200}]})};
  if(String(url).includes('/auctions/?'))return {ok:true,json:async()=>({auctions:[{id:113,name:'Test AH'}]})};
  throw Error('Unexpected URL '+url);
 };
 const s=createAuctionExplorerService({env:{BLIZZARD_CLIENT_ID:'x',BLIZZARD_CLIENT_SECRET:'y',EVERPATH_AH_HOUSE_ID:'113'},fetchImpl,projectRoot:'/not-existing'});
 const metadata=await s.handle({action:'houses'});assert.equal(metadata.houses[0].id,113);
 const r=await s.handle({action:'search',houseId:113,q:'2447'});assert.equal(r.items[0].lowestUnitCopper,100);
 assert.equal(JSON.stringify(r).includes('secret'),false);assert.equal(JSON.stringify(r).includes('auctionId'),false);
 await assert.rejects(()=>s.handle({action:'search',houseId:999,q:''}),/not listed/);
});
test('shopping basket quote excludes bids and accounts for whole-lot overbuy',async()=>{
 const {quoteAuctionIndex}=await import('../scripts/auction-explorer.mjs');
 const index=createAuctionIndex([{id:1,item:{id:2447},quantity:20,buyout:10000},{id:2,item:{id:765},quantity:100,bid:100}],[{id:3,item:{id:2447},quantity:3,unit_price:100}]);
 const result=quoteAuctionIndex(index,[{itemId:2447,quantity:5},{itemId:765,quantity:1}]);
 assert.equal(result.items[0].estimatedCostCopper,10300);assert.equal(result.items[0].overbuyQuantity,18);assert.equal(result.items[1].available,0);assert.equal(result.complete,false);assert.equal(result.estimatedTotalCopper,null);
 assert.throws(()=>quoteAuctionIndex(index,[{itemId:2447,quantity:0}]),/Invalid/);
});
