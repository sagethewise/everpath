import {createArchivedRecipeService} from './recipe-archive-service.mjs';
import {createQuestArchive} from './quest-archive.mjs';
import {withProviderArchive,createProviderArchiveReader} from './provider-archive-reader.mjs';
import {foreverFetch} from './forever-budget.mjs';
/** Server-only ForeverDB adapter. Does not expose the key or raw responses. */
const SLUGS = new Set(['alchemy','blacksmithing','enchanting','engineering','leatherworking','tailoring','herbalism','mining','skinning','cooking','first-aid','fishing']);
const cache = new Map();
const zoneText=v=>typeof v==='string'?v:typeof v?.name==='string'?v.name:typeof v?.n==='string'?v.n:null;
const onlyText=(v,n=180)=>typeof v==='string'?v.slice(0,n):null;
export function sanitizeRecipe(r,meta={}){
  if(!r || typeof r!=='object')return null;
  const skill=r.skill && typeof r.skill==='object'?r.skill:{};
  const learned=r.learnedFrom && typeof r.learnedFrom==='object'?r.learnedFrom:{};
  const src=Array.isArray(learned.sources)?learned.sources:[];
  const scrolls=[...(Array.isArray(r.recipeItems)?r.recipeItems:[]),...(Array.isArray(learned.items)?learned.items:[]),...(r.recipeItem?[r.recipeItem]:[])].map(i=>({id:Number.isSafeInteger(i?.itemId??i?.id)?i.itemId??i.id:null,name:onlyText(i?.name,130)})).filter(i=>i.id&&i.name);
  const sources=src.slice(0,30).map(s=>{
    if(!s||typeof s!=='object')return null;
    const position=s.location&&typeof s.location==='object'?s.location:{};
    const source=s.source&&typeof s.source==='object'?s.source:{};
    return {type:onlyText(s.type||s.method||s.kind,50),name:onlyText(s.name||s.npc?.name||s.vendor?.name||s.trainer?.name||s.quest?.name,120),zone:onlyText(zoneText(s.zone??position.zone??s.npc?.location?.zone??s.vendor?.location?.zone),120),seenInForever:s.seenInForever===true,origin:onlyText(s.source||source.name,80),priceCopper:Number.isSafeInteger(s.price)&&s.price>=0?s.price:null,id:Number.isSafeInteger(s.id??s.npc?.id??s.vendor?.id??s.quest?.id)?s.id??s.npc?.id??s.vendor?.id??s.quest?.id:null};
  }).filter(Boolean);
  return {spellId:Number(r.spellId),name:onlyText(r.name,150),skill:{orange:Number.isFinite(skill.orange)?skill.orange:null,yellow:Number.isFinite(skill.yellow)?skill.yellow:null,green:Number.isFinite(skill.green)?skill.green:null,grey:Number.isFinite(skill.grey)?skill.grey:null,orangeSource:onlyText(skill.orangeSource,30)},newInForever:r.newInForever===true,changedFromClassic:r.changedFromClassic===true,sources,scrolls,sourceCount:src.length,hasLearningInfo:Boolean(r.learnedFrom),speculation:r.speculation===true,build:onlyText(meta.build,60),url:typeof r.url==='string'&&r.url.startsWith('https://foreverdb.net/')?r.url:null};
}
export function createForeverDbService({env=process.env,fetchImpl=foreverFetch,now=Date.now}={}){fetchImpl=withProviderArchive(fetchImpl,{env});
  return async function lookup({slug,spellId,name}){
    const apiKey=env.FOREVERDB_API_KEY;
    if(!apiKey)throw new Error('FOREVERDB_API_KEY is missing in the local .env');
    if(typeof slug!=='string'||!SLUGS.has(slug))throw new Error('Invalid profession slug');
    if(!Number.isSafeInteger(spellId)||spellId<1||spellId>100000000)throw new Error('Invalid spell ID');
    if(typeof name!=='string'||name.length<1||name.length>180)throw new Error('Invalid recipe name');
    const key=`${slug}:${spellId}`;const found=cache.get(key);
    if(found&&now()-found.at<60000)return found.value;
    // Name filtering bounds API use; final match MUST be exact spell ID.
    let offset=0,matched=null,meta={},count=0;
    while(offset<200){
      const u=new URL(`https://api.foreverdb.net/api/v1/professions/${slug}`);
      u.searchParams.set('q',name);u.searchParams.set('limit','100');u.searchParams.set('offset',String(offset));
      const response=await fetchImpl(u.toString(),{headers:{'X-API-Key':apiKey,'Accept':'application/json','User-Agent':'Everpath/2.4 (local companion)'},signal:AbortSignal.timeout(12000)});
      if(!response.ok){if(response.status===429)throw new Error('ForeverDB rate limit exceeded; retry later');throw new Error(`ForeverDB API returned HTTP ${response.status}`)}
      const json=await response.json();meta=json.meta||{};
      if(env.FOREVERDB_DEVELOPER_ID&&meta.client&&meta.client!==env.FOREVERDB_DEVELOPER_ID)throw new Error('ForeverDB developer identity mismatch');
      const recipes=Array.isArray(json.data?.recipes)?json.data.recipes:[];
      count+=recipes.length;matched=recipes.find(r=>Number(r?.spellId)===spellId);
      if(matched||recipes.length<100)break;
      offset+=100;
    }
    const value={found:Boolean(matched),recipe:matched?sanitizeRecipe(matched,meta):null,checkedAt:new Date(now()).toISOString(),client:meta.client||null,build:meta.build||null,attribution:'Data from ForeverDB.net',attributionUrl:'https://foreverdb.net',inspected:count};
    cache.set(key,{at:now(),value});return value;
  };
}
export function foreverDbPlugin(){
  return {name:'everpath-local-foreverdb',apply:'serve',configureServer(server){
    // Read local secrets at development-server start; Vite does not populate process.env from .env by default.
    if(typeof process.loadEnvFile==='function'){try{process.loadEnvFile('.env')}catch{}}
    const lookup=createArchivedRecipeService({rpc:createQuestArchive({env:{...process.env}}).rpc});
    server.middlewares.use('/__everpath/foreverdb-recipe',async(req,res)=>{
      res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','private, no-store');
      if(req.method!=='POST'){res.statusCode=405;res.end(JSON.stringify({error:'Method not allowed'}));return}
      const host=String(req.headers.host||''),origin=String(req.headers.origin||'');
      let trusted=false;try{const u=new URL(origin);trusted=/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)&&u.host===host&&u.protocol==='http:'}catch{}
      if(!trusted){res.statusCode=403;res.end(JSON.stringify({error:'Local origin required'}));return}
      if(!String(req.headers['content-type']||'').startsWith('application/json')){res.statusCode=415;res.end(JSON.stringify({error:'JSON required'}));return}
      try{let body='';for await(const chunk of req){body+=chunk.toString();if(body.length>1024)throw Error('Request too large')}
        const parsed=JSON.parse(body);const value=await lookup({slug:parsed.slug,spellId:parsed.spellId,name:parsed.name});res.end(JSON.stringify(value));
      }catch(error){const message=error instanceof Error?error.message:'ForeverDB lookup failed';res.statusCode=/^(Invalid|Request too large)/.test(message)?400:502;res.end(JSON.stringify({error:message}));}
    });
  }};
}

// One paged profession request, not one request per recipe. No guessed requirements.
export function createProfessionSkillsService({env=process.env,fetchImpl=foreverFetch,archiveReader=createProviderArchiveReader({env})}={}){
 return async ({slug,offset=0})=>{
  if(!SLUGS.has(slug)||!Number.isSafeInteger(offset)||offset<0||offset>3000||offset%100!==0)throw Error('Invalid profession page');
  const u=new URL('https://api.foreverdb.net/api/v1/professions/'+slug);u.searchParams.set('limit','100');u.searchParams.set('offset',String(offset));
  let raw=await archiveReader('professions/'+slug,{limit:100,offset});
  if(!raw){if(!env.FOREVERDB_API_KEY)throw Error('FOREVERDB_API_KEY is missing');const res=await fetchImpl(u,{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json'},signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error('ForeverDB HTTP '+res.status);raw=await res.json();}
  const rows=raw.data?.recipes;if(!Array.isArray(rows))throw Error('Invalid source response');
  if(env.FOREVERDB_DEVELOPER_ID&&raw.meta?.client&&raw.meta.client!==env.FOREVERDB_DEVELOPER_ID)throw Error('ForeverDB developer identity mismatch');
  const records=rows.map(r=>{const s=sanitizeRecipe(r,raw.meta);if(!s||!Number.isSafeInteger(s.spellId)||s.spellId<1||!s.name)return null;const required=[r.requiredSkill,r.requiredSkillLevel,r.skillRequirement,r.requiresSkill,r.required_skill_level,r.skill?.required,r.skill?.requiredSkill,r.learnedFrom?.requiredSkill,r.learnedFrom?.skillRequirement].find(v=>Number.isSafeInteger(v)&&v>=0&&v<=999)??null;return {id:s.spellId,name:s.name,required,skill:s.skill,speculation:s.speculation}}).filter(Boolean);
  return {records,sourceStatus:raw.dataSource==='supabase-provider-archive'?'supabase-snapshot':'live-provider',nextOffset:rows.length===100&&offset<3000?offset+100:null,build:raw.meta?.build??null,attributionUrl:'https://foreverdb.net'};
 };
}
