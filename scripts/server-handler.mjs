import {createHash} from 'node:crypto';
import {windowAllowed} from './api-window.mjs';
import {catalogCache} from './catalog-cache.mjs';
import {createProviderArchiveReader,createArchivedZoneReader} from './provider-archive-reader.mjs';
/** Web-standard production adapter. Public read-only services accept same-origin JSON requests only. */
import {sharedRecipeCatalog} from './shared-recipe-catalog.mjs';
import {createServerRoutes} from './server-routes.mjs';
import {createQuestArchive} from './quest-archive.mjs';
const VERSION='2.12.0';
const KNOWN=new Set(['zone-npcs','zone-quests','vendor','quest-detail','trainer-details','world-updates','item-details','merchants-favor','trainers','instances','instance-guide','instance-access','gathering','acquisition','collection-catalog','collection-source','mount-media','foreverdb-recipe','profession-skills','item-media','ah-explorer','ah-quote','travel','hunter-pets','coverage','observed-trainer','workshop-class','archive-search','sync-progress','spell-catalogue','profession-recipe-catalogue','recipe-atlas-sources','recipe-item-sources','npc-catalogue','npc-catalogue-detail','item-catalogue','item-catalogue-detail','quest-catalogue','quest-catalogue-detail','journey-quests','class-journal','quest-reputation','reputation-catalogue','reputation-detail']);
const json=(body,status=200,extra={})=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...extra}});
export function requestRoute(request){const u=new URL(request.url);return u.searchParams.get('route')??u.pathname.replace(/^\/__everpath\//,'')}
export function trustedOrigin(request){try{const target=new URL(request.url),origin=new URL(request.headers.get('origin')||'');return origin.origin===target.origin&&(target.protocol==='https:'||target.protocol==='http:'&&['localhost','127.0.0.1'].includes(target.hostname))}catch{return false}}
async function readBody(request,maxBytes){
 const contentLength=request.headers.get('content-length');if(contentLength!==null&&Number(contentLength)>maxBytes)throw Error('Request too large');
 if(!request.body)throw Error('Invalid JSON body');const reader=request.body.getReader(),parts=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel();throw Error('Request too large')}parts.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length}
 let body;try{body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{throw Error('Invalid JSON body')}
 if(!body||typeof body!=='object'||Array.isArray(body))throw Error('Invalid JSON object');return body;
}
function failure(error){
 const message=error instanceof Error?error.message:'Source lookup unavailable';
 if(/^(Invalid|Unsupported|Expected|Choose|Too many|Material quantity|Request too large)/.test(message))return {status:/Request too large/.test(message)?413:400,message};
 if(/FOREVERDB_API_KEY|credentials.*missing|Missing Blizzard|Local ForeverDB connection/i.test(message))return {status:503,message:'The live source connection is not configured. Saved catalogs and maps remain available.'};
 if(/402|429|budget|limit/i.test(message))return {status:429,message:'The source request limit was reached. Saved information remains available; retry later.'};
 return {status:502,message:'The source could not be reached. Saved information remains available.'};
}
export function createServerHandler({env=process.env,createRoutes=()=>createServerRoutes({env}),logger=console}={}){
 const local=new Map();
 let routes=null;const cached=catalogCache();
 return async request=>{
  const route=requestRoute(request);
  if(route==='recipe-catalog')return sharedRecipeCatalog(request);
  // Fixed, preview-only diagnostic; no credential, raw payload, or arbitrary resource ID is exposed.
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='dungeons'){
   try{
    routes??=createRoutes();const handle=routes.get('instances');const catalog=await handle({journalCatalog:true});
    const rows=Array.isArray(catalog.instances)?catalog.instances:[];const live=rows.filter(i=>Number.isSafeInteger(i.id)&&i.id>0);
    return json({configured:Boolean(env.FOREVERDB_API_KEY),status:catalog.status,reason:catalog.reason??null,partial:catalog.partial,total:rows.length,live:live.length,reference:rows.length-live.length,dungeons:rows.filter(i=>i.kind==='dungeon').length,raids:rows.filter(i=>i.kind==='raid').map(i=>i.name)});
   }catch(error){return json({status:'unavailable',configured:Boolean(env.FOREVERDB_API_KEY)},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='quest-chain'){
   try{routes??=createRoutes();const result=await routes.get('quest-detail')({id:3525});const q=result.quest;return json({id:q.id,name:q.name,source:q.source,notImplemented:q.notImplemented??null,chain:q.chain??null,sourceStatus:result.sourceStatus??null})}catch{return json({status:'unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='item-tooltip'){
   try{routes??=createRoutes();const item=await routes.get('item-details')({id:10823});return json(item)}catch{return json({status:'unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='loot-coverage'){
   try{
    routes??=createRoutes();const handle=routes.get('instances'),itemDetails=routes.get('item-details');const catalog=await handle({journalCatalog:true});
    const rows=catalog.instances.filter(i=>i.id),unmapped=catalog.instances.filter(i=>!i.id).map(i=>({name:i.name,kind:i.kind}));
    const bucket=new URL(request.url).searchParams.get('batch')??'raids';
    const dungeons=rows.filter(i=>i.kind==='dungeon'),index=/^[0-6]$/.test(bucket)?Number(bucket):-1;
    const chosen=bucket==='raids'?rows.filter(i=>i.kind==='raid'):index>=0?dungeons.slice(index*4,index*4+4):[];
    if(!chosen.length)return json({status:'invalid-batch'},400);
    const results=[];
    for(const instance of chosen){
     try{
      const d=await handle({id:instance.id,loot:'full',...(instance.wingSlug?{wingSlug:instance.wingSlug}:{})}),j=d.journal;
      const bossLoot=j.bosses.flatMap(b=>b.loot),all=[...new Map([...bossLoot,...j.trash,...(j.notable??[])].map(i=>[i.itemId,i])).values()];
      const sample=all.find(i=>i.slot&&/rare|epic|uncommon|[234]/i.test(String(i.quality)))??all[0];let item=null;
      if(sample){try{const q=await itemDetails({id:sample.itemId});item={id:q.id,name:q.name,stats:q.stats.length,effects:q.effects.length,armor:q.armor,damage:q.damage,hiddenInClient:q.hiddenInClient,statsConfirmed:q.statsConfirmed}}catch{item={id:sample.itemId,status:'unavailable'}}}
      results.push({name:instance.name,id:instance.id,kind:instance.kind,bosses:j.bosses.length,bossLoot:bossLoot.length,trashLoot:j.trash.length,notableLoot:j.notable?.length??0,uniqueItems:all.length,sample:item});
     }catch{results.push({name:instance.name,id:instance.id,kind:instance.kind,status:'unavailable'})}
    }
    return json({batch:bucket,total:catalog.instances.length,live:rows.length,unmapped,results});
   }catch{return json({status:'unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='quest-coverage'){
   try{routes??=createRoutes();const handle=routes.get('instances');const catalog=await handle({journalCatalog:true});const bucket=new URL(request.url).searchParams.get('batch')??'raids';const selected=bucket==='raids'?catalog.instances.filter(i=>i.kind==='raid'):bucket==='dungeons'?catalog.instances.filter(i=>i.kind==='dungeon').slice(0,2):[];if(!selected.length)return json({status:'invalid-batch'},400);
   const results=[];for(const i of selected){try{const plan=await handle({questPlan:true,name:i.name,id:i.id});results.push({name:i.name,total:plan.quests.length,chainRecords:plan.chainRecords,chainLinked:plan.chainLinked,partial:plan.partial,attunement:plan.quests.filter(q=>q.attunement).map(q=>({id:q.id,name:q.name,side:q.side,previous:q.chain?.previous?.length??null}))})}catch{results.push({name:i.name,status:'unavailable'})}}
   return json({results})}catch{return json({status:'unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='shared-guides'){
   try{routes??=createRoutes();const read=routes.get('instance-guide'),results=[];for(const name of ['Razorfen Downs','Ragefire Chasm','Blackrock Spire','Barrow Deeps','Hyjal Summit',"Onyxia's Lair"]){const data=await read({name});results.push({name,status:data.status,guides:data.guides.map(g=>({slug:g.slug,bosses:g.payload.bosses?.length??0,quests:g.payload.quests?.length??0,sourceCommit:g.source_commit}))})}return json({results})}catch{return json({status:'unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='raid-guide-details'){
   try{routes??=createRoutes();const read=routes.get('instance-guide'),results=[];for(const name of ['Barrow Deeps','Hyjal Summit',"Onyxia's Lair"]){const result=await read({name});const g=result.guides[0]?.payload?.raidGuide;results.push({name,status:result.status,version:g?.version??null,bosses:g?.encounters?.length??0,phases:g?.encounters?.flatMap(b=>b.phases??[]).length??0,loot:g?.loot?.length??0,consumables:g?.prep?.consumables?.length??0,attunement:g?.access?.attunement?Object.fromEntries(Object.entries(g.access.attunement).map(([k,v])=>[k,v.length])):null,positioning:g?.encounters?.filter(b=>b.positionMode).length??0})}return json({results})}catch{return json({status:'unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='raid-overview'){
   try{routes??=createRoutes();const read=routes.get('instance-guide'),results=[];for(const name of ['Barrow Deeps','Hyjal Summit',"Onyxia's Lair"]){const g=(await read({name})).guides[0]?.payload?.raidGuide;results.push({name,overview:Boolean(g?.overview?.story?.length===3),quests:g?.access?.quests?.map(q=>({name:q.name,faction:q.faction??null}))??[],attunement:g?.access?.attunement?Object.fromEntries(Object.entries(g.access.attunement).map(([k,v])=>[k,v.length])):null,progression:g?.access?.progression?.[1]?.length??0,rep:g?.access?.reputation?.name??null,loot:g?.loot?.length??0,prep:g?.prep?.consumables?.length??0})}return json({results})}catch{return json({status:'unavailable'},502)}
  }
  // Bounded preview-only export of the already public normalized raid journal. No raw provider payload.
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='raid-snapshot'){
   try{routes??=createRoutes();const names={'barrow-deeps':'Barrow Deeps','hyjal-summit':'Hyjal Summit','onyxias-lair':"Onyxia's Lair"};const key=new URL(request.url).searchParams.get('raid');if(!Object.hasOwn(names,key))return json({status:'invalid-raid'},400);const read=routes.get('instances');const catalog=await read({journalCatalog:true});const entry=catalog.instances.find(i=>i.kind==='raid'&&i.name===names[key]&&Number.isSafeInteger(i.id)&&i.id>0);if(!entry)return json({status:'not-mapped'},404);const result=await read({id:entry.id,loot:'full'});return json({slug:key,capturedAt:new Date().toISOString(),instance:result.instance,journal:result.journal})}catch{return json({status:'unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='quest-archive-status'){
   try{const archive=createQuestArchive({env});const p=await archive.rpc('everpath_quest_catalog_progress'),q=await archive.readQuest(3525);return json({configured:archive.configured,indexed:p.indexed,detailed:p.detailed,reference:p.reference,pages:p.pages.length,sample:q?{id:q.quest.id,name:q.quest.name,previous:q.quest.chain?.previous?.length??0,savedAt:q.savedAt}:null})}catch{return json({status:'unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='provider-archive'){
   try{const read=createProviderArchiveReader({env}),results=[];for(const [path,params] of [['meta',{}],['dungeons',{limit:100,offset:0}],['dungeons/389',{loot:'full'}],['dungeons/3052',{loot:'full'}],['professions',{}]]){const saved=await read(path,params);results.push({path,source:saved?.dataSource??null,build:saved?.meta?.build??null,savedAt:saved?.savedAt??null,records:Array.isArray(saved?.data)?saved.data.length:null})}return json({results})}catch{return json({status:'unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='archived-zones'){
   try{const read=createArchivedZoneReader({env}),results=[];for(const zone of ['Teldrassil','Elwynn Forest','Durotar','Darkshore']){const row={zone};for(const kind of ['quests','vendors','creatures']){const q=await read(kind,zone);row[kind]={count:q?.data?.[kind]?.length??null,source:q?.sourceStatus??null,complete:q?.complete??false}}results.push(row)}return json({results})}catch{return json({status:'unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='archived-gathering'){
   try{const read=createProviderArchiveReader({env}),results=[];for(const zone of ['Teldrassil','Durotar','Zephras Isle']){for(const slug of ['herbalism','mining','skinning','fishing']){const q=await read('gathering/'+slug,{zone});results.push({zone,slug,source:q?.dataSource??null,savedAt:q?.savedAt??null})}}return json({results})}catch{return json({status:'unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='workshop-archive'){
   try{const {createWorkshopClassService}=await import('./workshop-class.mjs');const read=createWorkshopClassService({env,preferArchive:true,fetchImpl:async()=>{throw Error('Live fetch disabled for archive check')}}),classes=[];for(const className of ['druid','hunter','mage','paladin','priest','rogue','shaman','warlock','warrior']){const r=await read({kind:'class',className});classes.push({className,source:r.dataSource,origin:r.archiveOrigin,build:r.build,stale:r.archiveStale,abilities:r.data.abilities.length,trees:r.data.talentTrees.length})}const r=await read({kind:'spell',id:17});return json({classes,spell:{id:r.data.id,source:r.dataSource,build:r.build,stale:r.archiveStale,cdn:Boolean(r.cdnIcon)}})}catch{return json({status:'archive-unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='archive-search'){
   try{routes??=createRoutes();const search=routes.get('archive-search'),results=[];for(const query of ['3525','Power Word: Shield','Onyxia','Razorfen Downs']){const r=await search({query});results.push({query,status:r.status,source:r.source,count:r.results.length,first:r.results[0]??null})}return json({results})}catch{return json({status:'unavailable'},502)}
  }
  if(route==='health'&&env.VERCEL_ENV==='preview'&&request.method==='GET'&&new URL(request.url).searchParams.get('probe')==='sync-progress'){
   try{routes??=createRoutes();return json(await routes.get('sync-progress')({}))}catch{return json({status:'unavailable'},502)}
  }
  if(route==='health')return ['GET','HEAD'].includes(request.method)?(request.method==='HEAD'?new Response(null,{status:200}):json({status:'ok',version:VERSION,configured:{blizzard:Boolean(env.BLIZZARD_CLIENT_ID&&env.BLIZZARD_CLIENT_SECRET),foreverdb:Boolean(env.FOREVERDB_API_KEY)},source:'Blizzard / ForeverDB.net',mode:env.VERCEL?'production-functions':'local'})):json({error:'Method not allowed'},405,{Allow:'GET, HEAD'});
  if(!KNOWN.has(route))return json({error:'Unknown Everpath endpoint'},404);
  if(request.method!=='POST')return json({error:'POST required'},405,{Allow:'POST'});
  if(!trustedOrigin(request))return json({error:'Same-origin request required'},403);
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return json({error:'JSON required'},415);
  try{
   const body=await readBody(request,route==='ah-explorer'||route==='ah-quote'?8192:1024);
   routes??=createRoutes();const handle=routes.get(route);if(!handle)return json({error:'Unknown Everpath endpoint'},404);
   return json(await cached(route,body,async input=>{
    if(env.API_WINDOW_KEY){
      const ip=request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
      if(!ip)throw Error('Missing request context')
      const now=Date.now()
      if(local.size>0)for(const [id,slot] of local)if(slot.until<=now)local.delete(id)
      const clientId=createHash('sha256').update(ip).digest('hex')
      const slot=local.get(clientId)
      if(!slot&&local.size>=1024)throw Error('Request limit')
      const current=slot&&slot.until>now?slot:{hits:0,until:now+60000}
      local.set(clientId,current)
      if(++current.hits>180||current.blocked)throw Error('Request limit')
      const allowed=await windowAllowed(ip,'catalog',env)
      if(allowed===false){current.blocked=true;throw Error('Request limit')}
      // Keep local protection during a counter outage.
      if(allowed===null&&current.hits>30)throw Error('Request limit')
    }
    return handle(input)
   }));
  }catch(error){const outcome=failure(error);if(outcome.status>=500)logger.error('Everpath source lookup unavailable',{route,status:outcome.status,providerStatus:Number(/HTTP (\d{3})/.exec(error instanceof Error?error.message:'')?.[1])||null});return json({error:outcome.message},outcome.status,outcome.status===429?{'Retry-After':'60'}:{});}
 };
}
