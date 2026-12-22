import {createJourneyService} from './scripts/journey-service.mjs';
import {createInstanceAccessService} from './scripts/instance-access-service.mjs';
import {createNpcCatalogueService} from './scripts/npc-catalogue-service.mjs';
import {createQuestCatalogueService} from './scripts/quest-catalogue-service.mjs';
import {completenessPlugin} from './scripts/data-completeness.mjs';
import {collectionSourcePlugin} from './scripts/collection-source.mjs';
import {atlasDetailsPlugin} from './scripts/atlas-details.mjs';
import {mountMediaPlugin} from './scripts/mount-media.mjs';
import {worldAtlasPlugin} from './scripts/world-atlas.mjs';
import {collectionAcquisitionPlugin} from './scripts/collection-acquisition.mjs';
import {zoneNpcsPlugin} from './scripts/zone-npcs.mjs';
import {gatheringAtlasPlugin} from './scripts/gathering-atlas.mjs';
import {auctionExplorerPlugin} from './scripts/auction-explorer.mjs';
import {foreverDbPlugin} from './scripts/foreverdb-live.mjs';
import {recipeCatalogPlugin} from './scripts/recipe-catalog-plugin.mjs';
import {trainerSkillIndexPlugin} from './scripts/trainer-skill-index-plugin.mjs';
import {pageDocumentsPlugin} from './scripts/page-documents-plugin.mjs';
import {defineConfig,loadEnv,type Plugin} from 'vite';
import react from '@vitejs/plugin-react';
import {createRecipeItemService} from './scripts/recipe-item-service.mjs';
import {createRecipeAtlasService} from './scripts/recipe-atlas-service.mjs';
import {createItemCatalogueService} from './scripts/item-catalogue-service.mjs';
import {createCatalogueServices} from './scripts/catalogue-service.mjs';
import {createQuestArchive} from './scripts/quest-archive.mjs';
import {createQuoteService} from './scripts/ah-live-quote.mjs';

/** Dev-only server endpoint. Never exposed by the production Vite build. */
function localAuctionPrices(mode:string):Plugin{
 const env=loadEnv(mode,process.cwd(),'');
 const service=createQuoteService({env});
 return {name:'everpath-local-auction-prices',apply:'serve',configureServer(server){
  server.middlewares.use('/__everpath/ah-quote',async(req,res)=>{
   res.setHeader('Cache-Control','no-store, private');res.setHeader('Content-Type','application/json; charset=utf-8');
   if(req.method!=='POST'){res.statusCode=405;res.end(JSON.stringify({error:'Method not allowed'}));return}
   // Prevent arbitrary websites from triggering the local endpoint via browser requests.
   const origin=req.headers.origin,host=req.headers.host||'';
   let trusted=false;try{const u=new URL(origin||'');trusted=u.protocol==='http:'&&/^127\.0\.0\.1(?::\d+)?$/.test(host)&&u.host===host}catch{}
   if(!trusted){res.statusCode=403;res.end(JSON.stringify({error:'Local origin required'}));return}
   if(!String(req.headers['content-type']||'').startsWith('application/json')){res.statusCode=415;res.end(JSON.stringify({error:'JSON required'}));return}
   let buffer='';
   try{
    for await(const chunk of req){buffer+=chunk.toString();if(buffer.length>8192)throw Error('Request too large')}
    const result=await service.quote(JSON.parse(buffer));
    res.statusCode=200;res.end(JSON.stringify(result));
   }catch(e){const message=e instanceof Error?e.message:'Price lookup failed';
    const inputError=/^(Invalid|Expected|Choose|Too many|Material quantity|Request too large)/.test(message);
    res.statusCode=inputError?400:502;res.end(JSON.stringify({error:message}));}
  });
 }};
}
function localCatalogues(mode:string):Plugin {
 const env=loadEnv(mode,process.cwd(),'');
 const items=createItemCatalogueService({rpc:createQuestArchive({env}).rpc});
 const services=createCatalogueServices({rpc:createQuestArchive({env}).rpc});
 return {name:'everpath-local-catalogues',apply:'serve',configureServer(server){
  const questCatalogue=createQuestCatalogueService({rpc:createQuestArchive({env}).rpc});
  const npcCatalogue=createNpcCatalogueService({rpc:createQuestArchive({env}).rpc});
  for(const [path,read] of [['journey-quests',createJourneyService({rpc:createQuestArchive({env}).rpc})],['class-journal',services.classJournal],['quest-reputation',services.questReputation],['reputation-catalogue',services.reputation],['reputation-detail',services.reputationDetail],['quest-catalogue',questCatalogue.page],['quest-catalogue-detail',questCatalogue.detail],['instance-access',createInstanceAccessService({rpc:createQuestArchive({env}).rpc})],['npc-catalogue',npcCatalogue.page],['npc-catalogue-detail',npcCatalogue.detail],['item-catalogue',items.page],['item-catalogue-detail',items.detail],['spell-catalogue',services.spells],['profession-recipe-catalogue',services.professions],['recipe-atlas-sources',createRecipeAtlasService({rpc:createQuestArchive({env}).rpc})],['recipe-item-sources',createRecipeItemService({rpc:createQuestArchive({env}).rpc})]] as const)server.middlewares.use('/__everpath/'+path,async(req,res)=>{
   res.setHeader('Cache-Control','private, no-store');res.setHeader('Content-Type','application/json');
   if(req.method!=='POST'){res.statusCode=405;res.end('{}');return}
   if(!/^127\.0\.0\.1(?::\d+)?$/.test(req.headers.host||'')||req.headers.origin!=='http://'+req.headers.host){res.statusCode=403;res.end('{}');return}
   if(!String(req.headers['content-type']||'').startsWith('application/json')){res.statusCode=415;res.end('{}');return}
   try{let buffer='';for await(const chunk of req){buffer+=chunk.toString();if(buffer.length>4096)throw Error('Request too large')}res.end(JSON.stringify(await read(JSON.parse(buffer))))}catch{res.statusCode=502;res.end(JSON.stringify({error:'Catalogue unavailable'}))}
  })
 }}
}
export default defineConfig(({mode})=>({plugins:[react(),pageDocumentsPlugin(),recipeCatalogPlugin(),trainerSkillIndexPlugin(),completenessPlugin(),collectionSourcePlugin(),atlasDetailsPlugin(),mountMediaPlugin(),worldAtlasPlugin(),collectionAcquisitionPlugin(),foreverDbPlugin(),auctionExplorerPlugin(),gatheringAtlasPlugin(),zoneNpcsPlugin(),localAuctionPrices(mode),localCatalogues(mode)],define:{'import.meta.env.VITE_ENABLE_CLASS_WORKSHOP':JSON.stringify(process.env.VERCEL_ENV==='preview'&&['feature/everpath-class-workshop','feature/everpath-data-integration','feature/db-first-provider-budget'].includes(process.env.VERCEL_GIT_COMMIT_REF??'')||process.env.VERCEL_ENV===undefined&&mode==='development'&&process.env.VITE_ENABLE_CLASS_WORKSHOP==='true'?'true':'false'),'import.meta.env.VITE_ENABLE_DRUID_LAB':JSON.stringify(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='feature/warcraft-wiki-pilot'||process.env.VERCEL_ENV===undefined&&mode==='development'&&process.env.VITE_ENABLE_DRUID_LAB==='true'?'true':'false')},build:{target:'es2022'}}));
