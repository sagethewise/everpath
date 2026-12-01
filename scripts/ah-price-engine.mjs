/**
 * Everpath — read-only local Blizzard WoW Forever auction price engine.
 * Nothing is written to the web app or its imported Blizzard JSON catalogs.
 * Run: node --env-file=.env scripts/ah-price-engine.mjs --house-id 113 --recipe-id 123 --crafts 5
 * Or:  node --env-file=.env scripts/ah-price-engine.mjs --house-id 113 --items 2447:20,765:5
 * Never exposes OAuth tokens or uploads local data.
 */
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const safePositive = x => Number.isSafeInteger(x) && x > 0;
export function parseItemList(value){
 if (!value || !/^\d+:\d+(,\d+:\d+)*$/.test(value)) throw Error('Use --items ID:quantity,ID:quantity');
 const output = new Map();
 for(const pair of value.split(',')) {
  const [id,amount] = pair.split(':').map(Number);
  if (!safePositive(id)||!safePositive(amount)||amount>100000)throw Error('Invalid item ID or quantity');
  output.set(id,(output.get(id)||0)+amount);
 }
 if(output.size>60)throw Error('Limit the request to 60 different items');
 return [...output].map(([itemId,quantity])=>({itemId,quantity,name:null}));
}
export function recipeMaterials(data,id,crafts){
 if(!safePositive(id)||!safePositive(crafts)||crafts>999)throw Error('Invalid recipe ID or crafts');
 const r=data?.recipes?.find(x=>x.id===id);
 if(!r)throw Error('Recipe ID absent from local blizzard-recipes.json');
 if(r.status!=='received'||r.materialsStatus!=='complete'||!Array.isArray(r.reagents)||!r.reagents.length)throw Error('Recipe has no complete material records');
 const map=new Map();
 for(const m of r.reagents){
  if(!safePositive(m.itemId)||!safePositive(m.quantity))throw Error('Invalid reagent record');
  const prev=map.get(m.itemId);
  map.set(m.itemId,{itemId:m.itemId,quantity:(prev?.quantity||0)+m.quantity*crafts,name:m.name});
 }
 return {recipe:{id:r.id,name:r.name,crafts},items:[...map.values()]};
}
export function normalizeOffers(auctions,{commodity=false}={}){
 const output=[];
 for(const a of Array.isArray(auctions)?auctions:[]){
  const itemId=a?.item?.id;
  const quantity=a?.quantity;
  if(!safePositive(itemId)||!safePositive(quantity))continue;
  // Official API distinguishes whole-lot buyout and per-unit commodity price.
  if(commodity){
   const price=a?.unit_price;
   if(!safePositive(price))continue;
   output.push({itemId,quantity,unitCopper:price,totalCopper:price*quantity,kind:'commodity',auctionId:a.id});
  }else{
   const buyout=a?.buyout;
   if(!safePositive(buyout))continue; // bid-only listings are not purchasable immediately
   output.push({itemId,quantity,unitCopper:buyout/quantity,totalCopper:buyout,kind:'lot',auctionId:a.id});
  }
 }
 return output;
}
export function estimatePurchase(offers,wanted){
 if(!safePositive(wanted))throw Error('Wanted amount must be positive');
 const sorted=offers.slice().sort((a,b)=>a.unitCopper-b.unitCopper||a.totalCopper-b.totalCopper);
 let remaining=wanted,cost=0,bought=0,used=0;
 for(const o of sorted){
  if(remaining<=0)break;
  // Commodity unit_price permits purchasing part of a listing; ordinary auctions sell whole lot.
  const take=o.kind==='commodity'?Math.min(remaining,o.quantity):o.quantity;
  const price=o.kind==='commodity'?o.unitCopper*take:o.totalCopper;
  if(!Number.isSafeInteger(price)||!Number.isSafeInteger(cost+price))continue;
  cost+=price;bought+=take;remaining=Math.max(0,wanted-bought);used++;
 }
 const available=offers.reduce((sum,x)=>sum+x.quantity,0);
 const lowest=sorted.length?sorted[0].unitCopper:null;
 return {wanted,available,listingCount:offers.length,lowestUnitCopper:lowest,estimatedCostCopper:bought>=wanted?cost:null,estimatedPurchasedQuantity:bought,overbuyQuantity:Math.max(0,bought-wanted),listingCountUsed:used,covered:bought>=wanted};
}
export function formatMoney(copper){
 if(copper===null||copper===undefined||!Number.isFinite(copper))return 'N/A';
 const c=Math.round(copper);return `${Math.floor(c/10000)}g ${Math.floor(c%10000/100)}s ${c%100}c`;
}
export function parseArgs(argv){
 const flag=(name)=>{const i=argv.indexOf('--'+name);return i<0?null:argv[i+1]};
 const houseId=Number(flag('house-id')),rulesetId=Number(flag('ruleset-id')||1),crafts=Number(flag('crafts')||1);
 if(!safePositive(houseId)||!safePositive(rulesetId))throw Error('Supply --house-id N and optional --ruleset-id N');
 const recipeValue=flag('recipe-id'),itemsValue=flag('items');
 if(Boolean(recipeValue)===Boolean(itemsValue))throw Error('Specify exactly one of --recipe-id ID or --items ID:qty,...');
 if(recipeValue&&!safePositive(Number(recipeValue)))throw Error('Invalid recipe ID');
 if(!safePositive(crafts)||crafts>999)throw Error('Invalid crafts');
 return {houseId,rulesetId,recipeId:recipeValue?Number(recipeValue):null,itemsValue,crafts,skipCommodities:argv.includes('--skip-commodities')};
}
async function token(){
 const id=process.env.BLIZZARD_CLIENT_ID, secret=process.env.BLIZZARD_CLIENT_SECRET;
 if(!id||!secret)throw Error('Blizzard .env credentials are missing');
 const response=await fetch('https://oauth.battle.net/token',{method:'POST',headers:{Authorization:`Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'client_credentials'}),signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error(`OAuth HTTP ${response.status}`);
 const json=await response.json();if(typeof json.access_token!=='string')throw Error('OAuth token missing');
 return json.access_token;
}
async function fetchAuction(tokenString,{region,houseId,rulesetId},commodity){
 const url=new URL(`https://${region}.api.blizzard.com/data/wow/ruleset/${rulesetId}/auctions/${houseId}${commodity?'/commodities':''}`);
 url.searchParams.set('namespace',`dynamic-forever-${region}`);url.searchParams.set('locale',process.env.BLIZZARD_LOCALE||'en_GB');
 const response=await fetch(url,{headers:{Authorization:`Bearer ${tokenString}`,Accept:'application/json'},signal:AbortSignal.timeout(90000)});
 if(!response.ok)throw Error(`Auction endpoint HTTP ${response.status}${response.status===429?' (rate limit)':''}`);
 const json=await response.json();if(!json||typeof json!=='object')throw Error('Unexpected auction response');
 return json;
}
async function main(){
 const args=parseArgs(process.argv.slice(2));
 const region=(process.env.BLIZZARD_REGION||'eu').toLowerCase();
 if(!new Set(['eu','us','kr','tw']).has(region))throw Error('Unsupported region');
 const local=args.recipeId?recipeMaterials(JSON.parse(await readFile('src/data/blizzard-recipes.json','utf8')),args.recipeId,args.crafts):{recipe:null,items:parseItemList(args.itemsValue)};
 const credential=await token();
 const config={region,houseId:args.houseId,rulesetId:args.rulesetId};
 console.log(`Inspecting ${local.items.length} material IDs in Auction House ${args.houseId}, ruleset ${args.rulesetId}...`);
 const raw=await fetchAuction(credential,config,false);
 const normal=normalizeOffers(raw.auctions);
 let commodity=[];let commoditiesStatus='skipped';
 if(!args.skipCommodities){
  try{const second=await fetchAuction(credential,config,true);commodity=normalizeOffers(second.auctions,{commodity:true});commoditiesStatus='received';}
  catch(e){commoditiesStatus=`unavailable: ${e instanceof Error?e.message:'unknown error'}`;}
 }
 const searched=new Set(local.items.map(x=>x.itemId));
 // Neither raw market dump nor other players' listing detail is persisted.
 const matching=[...normal,...commodity].filter(o=>searched.has(o.itemId));
 const summaries=local.items.map(item=>{
  const offers=matching.filter(o=>o.itemId===item.itemId);
  const summary=estimatePurchase(offers,item.quantity);
  return {itemId:item.itemId,name:item.name,quantityNeeded:item.quantity,lowestUnitPrice:formatMoney(summary.lowestUnitCopper),estimatedShoppingCost:formatMoney(summary.estimatedCostCopper),...summary};
 });
 const totalComplete=summaries.every(x=>x.covered);
 const totalCopper=totalComplete?summaries.reduce((acc,x)=>acc+x.estimatedCostCopper,0):null;
 const report={generatedAt:new Date().toISOString(),source:'Blizzard WoW Forever auction listing snapshot',region,namespace:`dynamic-forever-${region}`,rulesetId:args.rulesetId,auctionHouseId:args.houseId,auctionHouseName:raw.name||null,recipe:local.recipe,commoditiesStatus,rawListingCounts:{regular:Array.isArray(raw.auctions)?raw.auctions.length:0,commodities:commodity.length},items:summaries,estimatedTotal:formatMoney(totalCopper),estimatedTotalCopper:totalCopper,complete:totalComplete,disclaimer:'Indicative active listings, not completed sale prices. Regular buyout purchases require whole lots; greedy offer order is not guaranteed mathematically cheapest. Ruleset/house mapping, duplicates and freshness must be verified. No automatic public display.'};
 await mkdir(path.resolve('imports'),{recursive:true});
 await writeFile('imports/forever-ah-price-report.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));
 console.log('Saved: imports/forever-ah-price-report.json (only matching item summaries, no raw listings).');
}
const isMain=process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(isMain)main().catch(e=>{console.error(e instanceof Error?e.message:'Price engine failed');process.exitCode=1});
