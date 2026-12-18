import {recipeCatalogPlugin} from './scripts/recipe-catalog-plugin.mjs';
import {trainerSkillIndexPlugin} from './scripts/trainer-skill-index-plugin.mjs';
import {readFileSync} from 'node:fs';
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
import {defineConfig,loadEnv,type Plugin} from 'vite';
import react from '@vitejs/plugin-react';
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
// Use the same response headers in browser QA as the deployed static site.
const previewHeaders=Object.fromEntries(JSON.parse(readFileSync(new URL('./vercel.json',import.meta.url),'utf8')).headers.find((rule:{source:string})=>rule.source==='/(.*)').headers.map((h:{key:string;value:string})=>[h.key,h.value]));
export default defineConfig(({mode})=>({plugins:[react(),recipeCatalogPlugin(),trainerSkillIndexPlugin(),completenessPlugin(),collectionSourcePlugin(),atlasDetailsPlugin(),mountMediaPlugin(),worldAtlasPlugin(),collectionAcquisitionPlugin(),foreverDbPlugin(),auctionExplorerPlugin(),gatheringAtlasPlugin(),zoneNpcsPlugin(),localAuctionPrices(mode)],build:{target:'es2022',manifest:true},preview:{headers:previewHeaders}}));
