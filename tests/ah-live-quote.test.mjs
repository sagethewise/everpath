import test from 'node:test';import assert from 'node:assert/strict';
import {validateQuoteRequest,aggregateQuote,createQuoteService} from '../scripts/ah-live-quote.mjs';
test('requires bounded real material ids and quantities',()=>{
 assert.deepEqual(validateQuoteRequest({items:[{itemId:5,quantity:2},{itemId:5,quantity:3}]}),[{itemId:5,quantity:5}]);
 assert.throws(()=>validateQuoteRequest({items:[{itemId:-1,quantity:1}]}));
 assert.throws(()=>validateQuoteRequest({items:Array.from({length:61},(_,i)=>({itemId:i+1,quantity:1}))}));
});
test('offers are matched by item ID, missing material cannot be priced',()=>{
 const r=aggregateQuote([{itemId:5,quantity:2},{itemId:9,quantity:1}],[{id:1,item:{id:5},quantity:2,buyout:100},{id:2,item:{id:42},quantity:9,buyout:1}],[],{auctionHouseId:113});
 assert.equal(r.items[0].estimatedCostCopper,100);assert.equal(r.items[0].lowestUnitPrice,'0g 0s 50c');assert.equal(r.complete,false);assert.equal(r.estimatedTotalCopper,null);
});
test('commodity price can cover partial quantity',()=>{
 const r=aggregateQuote([{itemId:5,quantity:2}],[],[{id:1,item:{id:5},quantity:12,unit_price:25}]);
 assert.equal(r.complete,true);assert.equal(r.estimatedTotalCopper,50);
});
test('live quote service honors local credentials and does not expose them',async()=>{
 const requests=[];const fetcher=async(url)=>{requests.push(String(url));return {ok:true,json:async()=>String(url).includes('oauth')?{access_token:'topsecret',expires_in:3600}:{auctions:[{id:1,item:{id:5},quantity:2,buyout:100}],name:'Example'}}};
 const service=createQuoteService({env:{BLIZZARD_REGION:'eu',BLIZZARD_CLIENT_ID:'test-id',BLIZZARD_CLIENT_SECRET:'test-secret'},fetcher});
 const quote=await service.quote({items:[{itemId:5,quantity:2}]});assert.equal(quote.complete,true);assert.equal(JSON.stringify(quote).includes('topsecret'),false);
 await service.quote({items:[{itemId:5,quantity:1}]});assert.equal(requests.length,3);
});
