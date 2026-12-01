import {foreverFetch} from './forever-budget.mjs';
/** Everpath local-only, read-only Auction House Explorer service. Never import into browser. */
import {createItemMetadataResolver} from './item-metadata.mjs';
import {validateQuoteRequest} from './ah-live-quote.mjs';
import {estimatePurchase} from './ah-price-engine.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const positive=x=>Number.isSafeInteger(x)&&x>0;
const finiteNonnegative=x=>Number.isSafeInteger(x)&&x>=0;
const clean=x=>typeof x==='string'?x.slice(0,160):'';
const itemIdOf=x=>x&&typeof x==='object'?Number(x.id??x.item_id):NaN;
const priceOf=x=>Number(x);
const byUnit=(a,b)=>a.unitCopper-b.unitCopper||a.auctionId-b.auctionId;
export const toMoney=c=>finiteNonnegative(c)?{copper:c,g:Math.floor(c/10000),s:Math.floor((c%10000)/100),c:c%100}:null;
export function normalizeAuction(row,commodity=false){
 const itemId=itemIdOf(row?.item),quantity=Number(row?.quantity);
 if(!positive(itemId)||!positive(quantity))return null;
 const auctionId=Number(row.id);if(!positive(auctionId))return null;
 const buyout=priceOf(row.buyout),unitPrice=priceOf(row.unit_price);
 const bid=priceOf(row.bid),bidPrice=priceOf(row.bid_price);
 let unitCopper=null,totalCopper=null,bidCopper=null;
 if(commodity&&positive(unitPrice)){
  unitCopper=unitPrice;totalCopper=unitCopper*quantity;
 }else if(positive(buyout)){
  totalCopper=buyout;unitCopper=Math.ceil(buyout/quantity);
 }else if(positive(bid)){
  bidCopper=bid;
 }else if(positive(bidPrice)){
  bidCopper=bidPrice;
 }else return null;
 if(totalCopper!==null&&(!Number.isSafeInteger(totalCopper)||!Number.isSafeInteger(unitCopper)))return null;
 if(bidCopper!==null&&!Number.isSafeInteger(bidCopper))return null;
 return {auctionId,itemId,quantity,unitCopper,totalCopper,bidCopper,commodity,timeLeft:clean(row.time_left),exactUnitCopper:commodity?unitPrice:null};
}
export function createAuctionIndex(regular=[],commodities=[],names=new Map()){
 const items=new Map();
 for(const [rows,isCommodity] of [[regular,false],[commodities,true]]){
  for(const raw of rows){const a=normalizeAuction(raw,isCommodity);if(!a)continue;
   let rec=items.get(a.itemId);if(!rec){rec={id:a.itemId,name:names.get(a.itemId)||null,listingCount:0,buyoutCount:0,bidOnlyCount:0,totalQuantity:0,lowestUnitCopper:null,offers:[]};items.set(a.itemId,rec)}
   rec.offers.push(a);rec.listingCount++;rec.totalQuantity+=a.quantity;
   if(a.unitCopper!==null){rec.buyoutCount++;rec.lowestUnitCopper=rec.lowestUnitCopper===null?a.unitCopper:Math.min(rec.lowestUnitCopper,a.unitCopper)}
   else rec.bidOnlyCount++;
  }
 }
 for(const rec of items.values())rec.offers.sort((a,b)=>{
  if(a.unitCopper===null)return b.unitCopper===null?a.auctionId-b.auctionId:1;
  if(b.unitCopper===null)return -1;
  return byUnit(a,b);
 });
 return items;
}
export function searchAuctionIndex(index,{q='',page=1,pageSize=25,sort='price',nameOverrides=new Map()}={}){
 const term=String(q).trim().toLowerCase().slice(0,120);const p=Math.max(1,Math.min(10000,Number(page)||1));
 const size=Math.max(1,Math.min(50,Number(pageSize)||25));
 let found=[...index.values()].filter(x=>!term||String(x.id).includes(term)||(nameOverrides.get(x.id)||x.name||'').toLowerCase().includes(term));
 const price=x=>x.lowestUnitCopper??Number.POSITIVE_INFINITY;
 found.sort(sort==='quantity'?(a,b)=>b.totalQuantity-a.totalQuantity||a.id-b.id:sort==='listings'?(a,b)=>b.listingCount-a.listingCount||a.id-b.id:sort==='name'?(a,b)=>(nameOverrides.get(a.id)||a.name||`Item ${a.id}`).localeCompare(nameOverrides.get(b.id)||b.name||`Item ${b.id}`): (a,b)=>price(a)-price(b)||a.id-b.id);
 return {total:found.length,page:p,pageSize:size,items:found.slice((p-1)*size,p*size).map(x=>({id:x.id,name:nameOverrides.get(x.id)||x.name||null,listingCount:x.listingCount,buyoutCount:x.buyoutCount,bidOnlyCount:x.bidOnlyCount,totalQuantity:x.totalQuantity,lowestUnitCopper:x.lowestUnitCopper}))};
}
export function detailAuctionIndex(index,id,page=1){
 const rec=index.get(Number(id));if(!rec)return null;
 const p=Math.max(1,Math.min(10000,Number(page)||1));
 return {item:{id:rec.id,name:rec.name,listingCount:rec.listingCount,buyoutCount:rec.buyoutCount,bidOnlyCount:rec.bidOnlyCount,totalQuantity:rec.totalQuantity,lowestUnitCopper:rec.lowestUnitCopper},page:p,pageSize:25,offers:rec.offers.slice((p-1)*25,p*25)};
}
export function quoteAuctionIndex(index,input){
 const requested=validateQuoteRequest({items:input});
 const items=requested.map(({itemId,quantity})=>{
  const record=index.get(itemId);
  const offers=(record?.offers??[]).filter(o=>o.unitCopper!==null).map(o=>({...o,unitCopper:o.commodity?o.exactUnitCopper:o.totalCopper/o.quantity,kind:o.commodity?'commodity':'lot'}));
  const estimate=estimatePurchase(offers,quantity);
  return {itemId,name:record?.name??null,quantityNeeded:quantity,...estimate};
 });
 const sum=items.reduce((n,item)=>n+(item.estimatedCostCopper??0),0);
 const complete=items.every(i=>i.covered)&&Number.isSafeInteger(sum);
 return {items,complete,estimatedTotalCopper:complete?sum:null,method:'Estimated purchase by ascending unit price; whole lots may overbuy. This is not a guaranteed cheapest combination.'};
}
function loadLocalNames(projectRoot){
 const names=new Map();const file=(name)=>{try{return JSON.parse(readFileSync(join(projectRoot,'src','data',name),'utf8'))}catch{return {}}};
 const recipes=file('blizzard-recipes.json');
 for(const r of recipes.recipes||[]){
  if(positive(Number(r.craftedItemId))&&r.name)names.set(Number(r.craftedItemId),clean(r.name));
  for(const x of r.reagents||[]){const id=Number(x.itemId);if(positive(id)&&x.name)names.set(id,clean(x.name))}
 }
 const pets=file('blizzard-pets.json');for(const p of pets.pets||[]){const id=Number(p.itemId);if(positive(id)&&p.name)names.set(id,clean(p.name))}
 return names;
}
function safeInt(x,defaultValue=1){const n=Number(x);return positive(n)?n:defaultValue}
function blizzardUrl(path,region='eu') {const u=new URL(`https://${region}.api.blizzard.com${path}`);u.searchParams.set('namespace',`dynamic-forever-${region}`);u.searchParams.set('locale','en_GB');return u.toString()}
export function createAuctionExplorerService({env=process.env,fetchImpl=foreverFetch,projectRoot=process.cwd(),ttlMs=120000}={}){
 const region=(env.BLIZZARD_REGION||'eu').toLowerCase();
 const rulesetId=safeInt(env.EVERPATH_AH_RULESET_ID,1);const defaultHouseId=safeInt(env.EVERPATH_AH_HOUSE_ID,113);
 if(!['eu','us','kr','tw'].includes(region))throw Error('Unsupported Blizzard region');
 let token=null,tokenUntil=0,houseList=null,houseListAt=0;
 const cache=new Map(),pending=new Map(),names=loadLocalNames(projectRoot),fdbCache=new Map();
 async function auth(){
  if(token&&Date.now()<tokenUntil)return token;
  if(!env.BLIZZARD_CLIENT_ID||!env.BLIZZARD_CLIENT_SECRET)throw Error('Blizzard credentials missing from local .env');
  const r=await fetchImpl('https://oauth.battle.net/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(`${env.BLIZZARD_CLIENT_ID}:${env.BLIZZARD_CLIENT_SECRET}`).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'client_credentials'}),signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error(`Blizzard OAuth HTTP ${r.status}`);const j=await r.json();if(!j.access_token)throw Error('Missing Blizzard OAuth token');token=j.access_token;tokenUntil=Date.now()+Math.max(30000,Number(j.expires_in||3600)*1000-60000);return token;
 }
 async function getJson(path,namespace='dynamic'){const u=new URL(blizzardUrl(path,region));u.searchParams.set('namespace',`${namespace}-forever-${region}`);const r=await fetchImpl(u.toString(),{headers:{Authorization:`Bearer ${await auth()}`,Accept:'application/json'},signal:AbortSignal.timeout(namespace==='static'?2000:90000)});if(!r.ok)throw Error(`Blizzard endpoint HTTP ${r.status}`);return r.json()}
 const metadata=createItemMetadataResolver({getBlizzard:path=>getJson(path,'static'),fetchImpl,env});
 const media=new Map();
 async function resolveNames(index,ids){const found=await metadata.resolvePage(ids);for(const [id,item] of found){names.set(id,item.name);media.set(id,item.iconUrl);const rec=index.get(id);if(rec)rec.name=item.name}return found}
 async function houses(force=false){
  if(!force&&houseList&&Date.now()-houseListAt<3600000)return houseList;
  const j=await getJson(`/data/wow/ruleset/${rulesetId}/auctions/`);
  if(!Array.isArray(j.auctions))throw Error('Auction House index is missing');
  houseList=j.auctions.filter(x=>positive(Number(x.id))).map(x=>({id:Number(x.id),name:clean(x.name)||`Auction House #${x.id}`,city:clean(x.city??x.location?.city)||null}));
  houseListAt=Date.now();return houseList;
 }
 async function snapshot(houseId,force=false){
  const valid=await houses();if(!valid.some(x=>x.id===houseId))throw Error('Auction House not listed in selected ruleset');
  const old=cache.get(houseId);if(!force&&old&&Date.now()-old.time<ttlMs)return old;
  if(pending.has(houseId))return pending.get(houseId);
  const promise=(async()=>{
   const j=await getJson(`/data/wow/ruleset/${rulesetId}/auctions/${houseId}`);
   if(!Array.isArray(j.auctions)&&!(j.auctions===undefined&&Number(j.id)===houseId))throw Error('Auction listings missing');
   const regular=Array.isArray(j.auctions)?j.auctions:[];
   let commodities=[],commoditiesStatus='available';
   try{const c=await getJson(`/data/wow/ruleset/${rulesetId}/auctions/${houseId}/commodities`);commodities=Array.isArray(c.auctions)?c.auctions:[];}catch{commoditiesStatus='not available'}
   const result={time:Date.now(),name:clean(j.name)||valid.find(x=>x.id===houseId)?.name||`Auction House #${houseId}`,regularCount:regular.length,commoditiesCount:commodities.length,commoditiesStatus,index:createAuctionIndex(regular,commodities,names)};
   // Bounded cache: do not retain multiple large auction books indefinitely.
   cache.clear();cache.set(houseId,result);return result;
  })();pending.set(houseId,promise);
  try{return await promise}finally{pending.delete(houseId)}
 }
 async function enrich(q){
  const term=q.trim().toLowerCase();if(term.length<3||/^\d+$/.test(term)||!env.FOREVERDB_API_KEY)return new Map();
  const prior=fdbCache.get(term);if(prior&&Date.now()-prior.time<60000)return prior.names;
  const u=new URL('https://foreverdb.net/api/v1/items');u.searchParams.set('q',q.slice(0,80));u.searchParams.set('limit','100');
  // Use ForeverDB only on explicit text searches. No bulk scans; short timeout, no credentials in response.
  try{
   const r=await fetchImpl(u.toString(),{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json','User-Agent':'Everpath/2.5 (local companion)'},signal:AbortSignal.timeout(10000)});
   if(!r.ok)return new Map();const j=await r.json();if(j.meta?.client&&j.meta.client!=='dev-0200')return new Map();
   const arr=Array.isArray(j.data)?j.data:Array.isArray(j.data?.items)?j.data.items:[];
   const mapped=new Map();for(const item of arr){const id=Number(item.id);if(positive(id)&&item.name) mapped.set(id,clean(item.name));}
   fdbCache.clear();fdbCache.set(term,{time:Date.now(),names:mapped});return mapped;
  }catch{return new Map()}
 }
 async function handle(body){
  if(!body||typeof body!=='object'||Array.isArray(body))throw Error('Invalid request');
  const action=body.action;
  if(action==='configuration')return {configured:Boolean(env.BLIZZARD_CLIENT_ID&&env.BLIZZARD_CLIENT_SECRET),region,rulesetId,defaultHouseId};
  if(action==='houses'){return {region,rulesetId,defaultHouseId,houses:await houses(),attribution:'Blizzard Game Data API'}};
  if(action!=='search'&&action!=='detail'&&action!=='quote')throw Error('Invalid action');
  const quoteItems=action==='quote'?validateQuoteRequest(body):null;
  const houseId=safeInt(body.houseId,defaultHouseId);
  const s=await snapshot(houseId,body.refresh===true);
  const meta={region,rulesetId,houseId,houseName:s.name,pricedItems:[...s.index.values()].filter(x=>x.buyoutCount>0).length,bidOnlyItems:[...s.index.values()].filter(x=>x.buyoutCount===0).length,fetchedAt:new Date(s.time).toISOString(),ageSeconds:Math.floor((Date.now()-s.time)/1000),regularCount:s.regularCount,commoditiesCount:s.commoditiesCount,commoditiesStatus:s.commoditiesStatus,attribution:'Blizzard Game Data API'};
  if(action==='quote')return {...meta,quote:quoteAuctionIndex(s.index,quoteItems)};
  if(action==='detail'){
   if(!positive(Number(body.itemId)))throw Error('Invalid item ID');
   if(s.index.has(Number(body.itemId))&&!s.index.get(Number(body.itemId)).name)await resolveNames(s.index,[Number(body.itemId)]);const details=detailAuctionIndex(s.index,body.itemId,body.page);if(details)details.item.iconUrl=media.get(Number(body.itemId))??null;return {...meta,details};
  }
  const q=String(body.q||'').trim().slice(0,80);const overrides=await enrich(q);
  for(const [id,name] of overrides){names.set(id,name);const record=s.index.get(id);if(record)record.name=name}
  const first=searchAuctionIndex(s.index,{q,page:body.page,sort:body.sort});
  await resolveNames(s.index,first.items.filter(i=>!i.name).map(i=>i.id));
  // Keep page membership stable while its names resolve, including name sort.
  const items=first.items.map(i=>({...i,name:s.index.get(i.id)?.name??null,iconUrl:media.get(i.id)??null}));
  return {...meta,...first,items,unresolvedNames:items.filter(i=>!i.name).length,nameSource:'Exact Blizzard item IDs + ForeverDB fallback + local names',foreverDbAttribution:env.FOREVERDB_API_KEY?'https://foreverdb.net':null};
 }
 return {handle};
}
export function auctionExplorerPlugin(){return {name:'everpath-local-auction-explorer',apply:'serve',configureServer(server){
  if(typeof process.loadEnvFile==='function'){try{process.loadEnvFile('.env')}catch{}}
  const service=createAuctionExplorerService({env:{...process.env}});
  server.middlewares.use('/__everpath/ah-explorer',async(req,res)=>{
   res.setHeader('Cache-Control','private, no-store');res.setHeader('Content-Type','application/json; charset=utf-8');
   if(req.method!=='POST'){res.statusCode=405;res.end(JSON.stringify({error:'Method not allowed'}));return}
   const host=String(req.headers.host||''),origin=String(req.headers.origin||'');
   let trusted=false;try{const o=new URL(origin);trusted=o.protocol==='http:'&&o.host===host&&/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)}catch{}
   if(!trusted){res.statusCode=403;res.end(JSON.stringify({error:'Local origin required'}));return}
   if(!String(req.headers['content-type']||'').startsWith('application/json')){res.statusCode=415;res.end(JSON.stringify({error:'JSON required'}));return}
   try{let raw='';for await(const chunk of req){raw+=chunk.toString();if(raw.length>8192)throw Error('Request too large')}
    const result=await service.handle(JSON.parse(raw));res.end(JSON.stringify(result));
   }catch(e){const message=e instanceof Error?e.message:'AH lookup failed';res.statusCode=/^(Invalid|Request too large)/.test(message)?400:502;res.end(JSON.stringify({error:message}));}
  });
 }};}
