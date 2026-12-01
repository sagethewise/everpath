/** Server-side only. Never import in React/browser code. */
import {estimatePurchase,normalizeOffers,formatMoney} from './ah-price-engine.mjs';

const validPositive=x=>Number.isSafeInteger(x)&&x>0;
export function validateQuoteRequest(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||!Array.isArray(body.items))throw Error('Expected items array');
 if(body.items.length<1||body.items.length>60)throw Error('Choose 1–60 materials');
 const aggregate=new Map();
 for(const row of body.items){
  if(!row||!validPositive(row.itemId)||!validPositive(row.quantity)||row.quantity>100000)throw Error('Invalid material item ID or quantity');
  const next=(aggregate.get(row.itemId)||0)+row.quantity;
  if(next>100000)throw Error('Material quantity limit exceeded');
  aggregate.set(row.itemId,next);
 }
 if(aggregate.size>60)throw Error('Too many materials');
 return [...aggregate].map(([itemId,quantity])=>({itemId,quantity}));
}
export function aggregateQuote(items,regular=[],commodities=[],meta={}){
 const requested=new Set(items.map(x=>x.itemId));
 const selected=[...normalizeOffers(regular),...normalizeOffers(commodities,{commodity:true})].filter(x=>requested.has(x.itemId));
 const lookup=new Map();
 for(const offer of selected){const list=lookup.get(offer.itemId)||[];list.push(offer);lookup.set(offer.itemId,list)}
 const rows=items.map(({itemId,quantity})=>{
  const x=estimatePurchase(lookup.get(itemId)||[],quantity);
  return {itemId,quantityNeeded:quantity,available:x.available,listingCount:x.listingCount,covered:x.covered,lowestUnitPrice:formatMoney(x.lowestUnitCopper),estimatedShoppingCost:formatMoney(x.estimatedCostCopper),estimatedCostCopper:x.estimatedCostCopper,overbuyQuantity:x.overbuyQuantity};
 });
 const complete=rows.every(x=>x.covered);
 const estimatedTotalCopper=complete?rows.reduce((sum,x)=>sum+x.estimatedCostCopper,0):null;
 return {generatedAt:new Date().toISOString(),...meta,items:rows,complete,estimatedTotal:formatMoney(estimatedTotalCopper),estimatedTotalCopper,disclaimer:'Indicative asking prices only. Full lots may require overbuy. Cheapest combination not guaranteed; AH/ruleset mapping remains unverified.'};
}
function apiUrl(region,rulesetId,houseId,commodity){
 const u=new URL(`https://${region}.api.blizzard.com/data/wow/ruleset/${rulesetId}/auctions/${houseId}${commodity?'/commodities':''}`);
 u.searchParams.set('namespace',`dynamic-forever-${region}`);u.searchParams.set('locale','en_GB');return u;
}
/** Holds raw listing data only in Node's local memory for up to 2 minutes. */
export function createQuoteService({env=process.env,fetcher=fetch,ttlMs=120000}={}){
 const region=(env.BLIZZARD_REGION||'eu').toLowerCase();
 const rulesetId=Number(env.EVERPATH_AH_RULESET_ID||1);
 const houseId=Number(env.EVERPATH_AH_HOUSE_ID||113);
 if(!['eu','us','kr','tw'].includes(region)||!validPositive(rulesetId)||!validPositive(houseId))throw Error('Invalid AH server configuration');
 let token=null,tokenExpires=0,snapshot=null,inflight=null;
 async function auth(){
  if(token&&Date.now()<tokenExpires)return token;
  if(!env.BLIZZARD_CLIENT_ID||!env.BLIZZARD_CLIENT_SECRET)throw Error('Missing Blizzard API credentials in .env');
  const response=await fetcher('https://oauth.battle.net/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(`${env.BLIZZARD_CLIENT_ID}:${env.BLIZZARD_CLIENT_SECRET}`).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'client_credentials'}),signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error(`Blizzard OAuth HTTP ${response.status}`);
  const data=await response.json();if(typeof data.access_token!=='string')throw Error('Blizzard authentication response invalid');
  token=data.access_token;tokenExpires=Date.now()+Math.max(30000,Math.min(Number(data.expires_in||3600)*1000-60000,3500000));return token;
 }
 async function getListings(commodity,accessToken){
  const response=await fetcher(apiUrl(region,rulesetId,houseId,commodity),{headers:{Authorization:`Bearer ${accessToken}`,Accept:'application/json'},signal:AbortSignal.timeout(90000)});
  if(!response.ok)throw Error(`Auction House ${commodity?'commodities':'listings'} HTTP ${response.status}`);
  const body=await response.json();if(!Array.isArray(body?.auctions))throw Error('Invalid Auction House response');
  return {auctions:body.auctions,name:body.name||null};
 }
 async function refresh(force=false){
  if(!force&&snapshot&&Date.now()-snapshot.fetchedAt<ttlMs)return snapshot;
  if(inflight)return inflight;
  inflight=(async()=>{
   const accessToken=await auth();
   const regular=await getListings(false,accessToken);
   let commodities=[],commodityStatus='received';
   try{commodities=(await getListings(true,accessToken)).auctions}catch(e){commodityStatus=e instanceof Error?e.message:'unavailable'}
   snapshot={fetchedAt:Date.now(),regular:regular.auctions,commodities,name:regular.name,commodityStatus};return snapshot;
  })();
  try{return await inflight}finally{inflight=null}
 }
 return {async quote(body){
  const items=validateQuoteRequest(body);
  const s=await refresh(Boolean(body.refresh));
  return aggregateQuote(items,s.regular,s.commodities,{region,namespace:`dynamic-forever-${region}`,rulesetId,auctionHouseId:houseId,auctionHouseName:s.name,commoditiesStatus:s.commodityStatus,snapshotAgeSeconds:Math.round((Date.now()-s.fetchedAt)/1000)});
 }};
}
