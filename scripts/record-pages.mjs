/** Item, quest and spell pages with their saved text in the served HTML. Saved data only: never calls the game data provider. */
import {readFileSync} from 'node:fs';
import {SITE,recordTitle} from '../src/lib/page-meta.mjs';
import {createItemCatalogueService} from './item-catalogue-service.mjs';
import {createQuestCatalogueService} from './quest-catalogue-service.mjs';
import {dungeonName,dungeonPath} from '../src/lib/dungeon-path.mjs';
import {createQuestArchive} from './quest-archive.mjs';
import {createLinkPreviews} from './link-preview.mjs';
const DAY=86400;
export const escapeHtml=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const e=escapeHtml;
const text=v=>typeof v==='string'&&v.trim()?v.trim():typeof v==='number'?String(v):null;
const link=(href,name)=>`<a href="${e(href)}">${e(name)}</a>`;
const section=(title,rows)=>rows.length?`<section class="panel ep-cat-panel"><h2>${title}</h2><ul>${rows.map(r=>`<li>${r}</li>`).join('')}</ul></section>`:'';
const facts=rows=>{const known=rows.filter(([,v])=>text(v)!==null);return known.length?`<section class="panel ep-cat-panel"><dl>${known.map(([k,v])=>`<div><dt>${k}</dt><dd>${e(v)}</dd></div>`).join('')}</dl></section>`:''};
const shorten=v=>v.length>160?v.slice(0,157).replace(/\s+\S*$/,'')+'…':v;
const list=v=>Array.isArray(v)?v:[];
const place=c=>{const zone=text(c.zone),instance=text(c.instance),at=c.coordinates??c;return [e(c.name),instance?link(dungeonPath(instance),instance):zone&&link('/atlas?'+new URLSearchParams({mode:'npcs',zone,q:c.name}),zone),Number.isFinite(at.x)&&Number.isFinite(at.y)&&`${at.x}, ${at.y}`].filter(Boolean).join(' · ')};

const factLines=f=>f?[f.damage&&`${f.damage.min}–${f.damage.max} damage${f.speed?`, speed ${f.speed}`:''}`,f.armor&&`${f.armor} armor`,...list(f.stats).map(s=>`${s.value>0?'+':''}${s.value} ${s.name}`),...list(f.effects).map(x=>x.text)].filter(Boolean):[];
function itemPage(r){
 const i=r.item,recipe=x=>`${link(`/spells/${x.recipe_id}?`+new URLSearchParams({from:'catalogue',profession:x.profession,recipe:x.recipe_name}),x.recipe_name)} · ${e(x.profession)}${x.quantity?` · ×${e(x.quantity)}`:''}`;
 const crafted=r.recipes.filter(x=>x.role==='output'),used=r.recipes.filter(x=>x.role==='reagent');
 const kind=[i.quality,i.subclass,i.category].filter(Boolean).join(' · ');
 const sources=[crafted.length&&'crafting recipe',used.length&&`${used.length} recipes that use it`,r.quests.length&&'quest rewards',r.creatures.length&&'creature drops',r.loot?.rows.length&&'dungeon and raid loot',r.sources?.length&&'vendor and gathering sources'].filter(Boolean);
 return {name:i.name,catalogue:['/item-catalogue','Item Catalogue'],summary:`${i.name} in WoW Forever: ${[i.quality?.toLowerCase(),i.subclass??i.category].filter(Boolean).join(' ')||'item'}${i.itemLevel?`, item level ${i.itemLevel}`:''}.${sources.length?` See ${sources.join(', ')}.`:''}`,
  // Without a source or a use the page has nothing beyond the name.
  indexed:sources.length+r.spells.length+factLines(r.facts).length>0,
  body:facts([['Type',kind],['Item level',i.itemLevel],['Required level',i.requiredLevel||null]])+section('Stats',factLines(r.facts).map(e))+section('Dungeon and raid loot',list(r.loot?.rows).map(x=>[link(dungeonPath(x.wing_slug??x.instance_name),x.instance_name),text(x.boss)??text(x.creature)].filter(Boolean).map((v,n)=>n?e(v):v).join(' · ')))+section('Where to find',list(r.sources).map(x=>x.kind==='vendor'?place({zone:x.zone,...x.place,name:x.name}):e([x.name,x.zone].join(' · '))))+section('Crafted by',crafted.map(recipe))+section('Used in recipes',used.map(recipe))+section('Quest reward references',r.quests.map(q=>`${link('/quests/'+q.id,q.name)}${q.zone?' · '+e(q.zone):''}`))+section('Creature drop references',r.creatures.map(c=>place({...c.place,name:c.name})))+section('Related item spells',r.spells.map(s=>link('/spells/'+s.id,s.name)))};
}
function questPage({quest:q,related},full){
 const saved=full?.quest?.id===q.id&&full.quest.name===q.name?full.quest:null,side=text(q.side)&&q.side!=='both'?q.side:null,where=text(q.zone)??text(saved?.starts?.[0]?.instance);
 const chain=rows=>rows.map(x=>`${link('/quests/'+x.id,x.name)} · ${e(x.relation)}`);
 const starts=list(saved?.starts),ends=list(saved?.ends);
 return {name:q.name,catalogue:['/quest-catalogue','Quest Catalogue'],summary:`${q.name} is a${q.level?` level ${q.level}`:''}${side?` ${side}`:''} quest in WoW Forever${where?`, ${where}`:''}.${starts[0]?.name?` Starts at ${starts[0].name}.`:''}`,indexed:true,
  body:facts([['Zone',where],['Level',q.level],['Required level',q.requiredLevel],['Faction',side]])+(text(saved?.description)?`<section class="panel ep-cat-panel"><p>${e(saved.description)}</p></section>`:'')
   +section('Starts at',starts.map(place))+section('Objectives',list(saved?.objectives).filter(o=>text(o?.name)).map(o=>e(o.name)+(o.count>1?` · ×${e(o.count)}`:'')))+section('Ends at',ends.map(place))
   +section('Rewards',[...list(saved?.rewards),...list(saved?.rewardChoices)].filter(x=>text(x?.name)).map(x=>Number.isSafeInteger(x.id)&&x.id>0?link('/items/'+x.id,x.name):e(x.name)))
   +section('Dungeons and raids',list(related?.instances).map(x=>link(dungeonPath(x.slug),dungeonName(x.slug)??x.slug)))+section('Earlier in the chain',chain(q.chain.previous))+section('Next in the chain',chain(q.chain.next))+(text(q.zone)?`<p>${link('/atlas?'+new URLSearchParams({mode:'quests',zone:q.zone}),'See '+q.zone+' quests on the map')}</p>`:'')};
}
function spellPage(r){
 const s=r.data,description=text(s.description),seconds=v=>v>0?v/1000+' sec':null;
 return {name:s.name,catalogue:['/spell-catalogue','Spell Catalogue'],summary:description?`${s.name}: ${description}`:`${s.name} spell details for WoW Forever.`,indexed:Boolean(description),
  body:(description?`<section class="panel ep-cat-panel"><p>${e(description)}</p></section>`:'')+facts([['Rank',s.rank],['Required level',s.requiredLevel],['School',s.school],['Cast time',seconds(s.castTimeMs)],['Cooldown',seconds(s.cooldownMs)],['Range',s.rangeYards?.max?s.rangeYards.max+' yd':null],['Cost',list(s.costs).map(c=>c.text).filter(Boolean).join(', ')]])};
}

export function createRecordPages({env=process.env,rpc,template,logger=console}={}){
 const archive=createQuestArchive({env}),read=rpc??archive.rpc;
 const items=createItemCatalogueService({rpc:read}),quests=createQuestCatalogueService({rpc:read});
 const previews=createLinkPreviews({rpc:read}),recordId=(kind,v)=>{const id=/^[1-9]\d{0,8}$/.test(v??'')?Number(v):null;return id&&Object.hasOwn(loaders,kind)&&(kind==='quests'||id<=100000000)?id:null};
 const loaders={
  items:async id=>{const r=await items.detail({id});return r.item?{record:r,page:itemPage(r)}:null},
  // The full record adds quest givers and objectives; the page still works without it.
  quests:async id=>{const [r,full]=await Promise.all([quests.detail({id}),read('everpath_read_quest',{p_id:id}).catch(()=>null)]);return r.quest?{record:r,page:questPage(r,full)}:null},
  spells:async id=>{const r=await read('everpath_read_workshop_record',{p_kind:'spell',p_key:String(id)});return r?.data&&Number(r.data.id)===id&&text(r.data.name)?{record:r,page:spellPage(r)}:null}
 };
 let html=null;const home=()=>html??=template??readFileSync(new URL('../dist/app.html',import.meta.url),'utf8');
 const respond=(body,status,cache,type='text/html; charset=utf-8')=>new Response(body,{status,headers:{'Content-Type':type,'Cache-Control':cache,'X-Content-Type-Options':'nosniff'}});
 function render(kind,id,{record,page}){
  const url=`${SITE}/${kind}/${id}`,title=e(recordTitle(kind,page.name)),summary=e(shorten(page.summary)),[href,label]=page.catalogue;
  const crumbs={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['Everpath',SITE+'/'],[label,SITE+href],[page.name,url]].map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))};
  const data=JSON.stringify({path:`/${kind}/${id}`,record}).replace(/</g,'\\u003c');
  const main=`<main class="page-body page-body--wide ep-catalogue"><nav class="bread" aria-label="Breadcrumb">${link(href,label)} › #${id}</nav><section class="page-hero"><div><h1>${e(page.name)}</h1></div></section>${page.body}<p><small>Data from <a href="https://foreverdb.net" rel="noopener">ForeverDB.net</a></small></p></main>`;
  const values={'name="description"':summary,'property="og:description"':summary,'name="twitter:description"':summary,'property="og:title"':title,'name="twitter:title"':title,'property="og:url"':url,'name="robots"':page.indexed?'index, follow, max-image-preview:large':'noindex, follow'};
  let out=home();
  for(const [attribute,value] of Object.entries(values))out=out.replace(new RegExp(`(<meta ${attribute} content=")[^"]*`),(_,start)=>start+value);
  return out.replace(/<title>[^<]*<\/title>/,()=>`<title>${title}</title>${page.indexed?`<link rel="canonical" href="${url}"/>`:''}<script type="application/ld+json">${JSON.stringify(crumbs).replace(/</g,'\\u003c')}</script>`)
   .replace(/<main[\s\S]*?<\/main>/,()=>main).replace('</body>',()=>`<script type="application/json" id="ep-record">${data}</script></body>`);
 }
 async function page(kind,idText){
  const id=recordId(kind,idText);
  if(!id)return respond(home(),404,'public, max-age=0, s-maxage=3600');
  try{
   const found=await loaders[kind](id);
   return found?respond(render(kind,id,found),200,`public, max-age=0, s-maxage=${7*DAY}, stale-while-revalidate=${30*DAY}`):respond(home(),404,`public, max-age=0, s-maxage=${DAY}`);
  }catch{
   // 503 asks search engines to come back later; visitors still get the app, which can retry.
   logger.error('Everpath record page unavailable',{kind});return respond(home(),503,'no-store');
  }
 }
 /** The card over a link. A GET address, so the CDN answers repeats without running this function. */
 async function preview(kind,idText){
  const json=(value,status,cache)=>{const r=respond(JSON.stringify(value),status,cache,'application/json; charset=utf-8');r.headers.set('X-Robots-Tag','noindex');return r};
  const id=recordId(kind,idText);
  if(!id)return json(null,404,'public, max-age=3600, s-maxage=3600');
  try{const found=await previews(kind,id);return json(found,found?200:404,`public, max-age=3600, s-maxage=${found?7*DAY:DAY}, stale-while-revalidate=${30*DAY}`)}
  catch{logger.error('Everpath link preview unavailable',{kind});return json(null,503,'no-store')}
 }
 /** Every quest page. The archive returns 100 rows at a time, so the result is cached for a week. */
 const sitemapResponse=xml=>respond(xml,200,`public, max-age=0, s-maxage=${7*DAY}, stale-while-revalidate=${30*DAY}`,'application/xml; charset=utf-8');
 let sitemapBody=null;
 async function sitemap(){
  if(sitemapBody&&sitemapBody.until>Date.now())return sitemapResponse(sitemapBody.xml);
  try{
   const ids=[];let after=0;
   for(let n=0;n<450&&after!==null;n++){const r=await quests.page({after,limit:100});ids.push(...r.rows.map(q=>q.id));after=r.nextAfter}
   const xml=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${ids.map(id=>`<url><loc>${SITE}/quests/${id}</loc></url>`).join('\n')}\n</urlset>\n`;
   sitemapBody={xml,until:Date.now()+DAY*1000};return sitemapResponse(xml);
  }catch{logger.error('Everpath quest sitemap unavailable');return respond('Sitemap unavailable',503,'no-store','text/plain; charset=utf-8')}
 }
 return async request=>{
  const query=new URL(request.url).searchParams,kind=query.get('page');
  return kind==='quest-sitemap'?sitemap():kind==='preview'?preview(query.get('kind'),query.get('id')):page(kind,query.get('id'));
 };
}
