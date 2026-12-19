import {createArchivedProviderFetch} from './provider-archive-read.mjs';
import {createAtlasDatabaseServices} from './atlas-database-services.mjs';
import {createAddonCoverageService} from './addon-coverage.mjs';
/** Shared service registry for the production API. Catalogs and provider keys remain server-side. */
import {createZoneRepository,createZoneNpcService,createZoneQuestService,createVendorService} from './zone-npcs.mjs';
import {createAtlasDetailsService} from './atlas-details.mjs';
import {createWorldAtlasService} from './world-atlas.mjs';
import {createGatheringService} from './gathering-atlas.mjs';
import {createAcquisitionService} from './collection-acquisition.mjs';
import {createCollectionService} from './collection-source.mjs';
import {createMountMediaService} from './mount-media.mjs';
import {createForeverDbService,createProfessionSkillsService} from './foreverdb-live.mjs';
import {createAuctionExplorerService} from './auction-explorer.mjs';
import {createQuoteService} from './ah-live-quote.mjs';
import {cumulativeRoutes} from './data-completeness.mjs';
import {createItemMediaService} from './item-media.mjs';
import {foreverFetch} from './forever-budget.mjs';
export function createServerRoutes({env=process.env,fetchImpl=foreverFetch,projectRoot=process.cwd()}={}){
 const options={env,fetchImpl:createArchivedProviderFetch({env,liveFetch:(input,init)=>{if(!env.FOREVERDB_API_KEY)throw Error('FOREVERDB_API_KEY is missing');return fetchImpl(input,init)},workerManaged:true})},repository=createZoneRepository(options);
 const npcs=createZoneNpcService({...options,repository}),quests=createZoneQuestService({...options,repository}),vendor=createVendorService(options);
 const details=createAtlasDetailsService({...options,archiveEnabled:Boolean((env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL)&&env.SUPABASE_SERVICE_ROLE_KEY)}),world=createWorldAtlasService(options),gathering=createGatheringService(options);
 const acquisition=createAcquisitionService(options),collections=createCollectionService({...options,acquisition});
 const media=createMountMediaService({...options,loadCatalog:()=>collections.catalog({kind:'mount'})});
 const auction=createAuctionExplorerService({...options,projectRoot}),quotes=createQuoteService({env,fetcher:fetchImpl});
 const cumulative=cumulativeRoutes({env,fetchImpl,npcs,quests,vendor,trainers:world.trainers,quest:details.quest,gathering});
 const db=createAtlasDatabaseServices({routes:{...cumulative,trainer:details.trainer},env});
 return new Map([
  ['addon-coverage',createAddonCoverageService({env})],
  ['zone-npcs',db.npcs],['zone-quests',db.quests],['vendor',db.vendor],
  ['quest-detail',db.quest],['trainer-details',db.trainer],['world-updates',details.changes],['item-details',details.item],['merchants-favor',details.favor],
  ['trainers',db.trainers],['instances',world.instances],['gathering',db.gathering],['travel',db.travel],['hunter-pets',cumulative.hunterPets],['coverage',cumulative.coverage],['observed-trainer',cumulative.observedTrainer],
  ['acquisition',acquisition],['collection-catalog',collections.catalog],['collection-source',collections.source],['mount-media',media],
  ['foreverdb-recipe',createForeverDbService(options)],['profession-skills',createProfessionSkillsService(options)],['item-media',createItemMediaService(options)],['ah-explorer',auction.handle],['ah-quote',quotes.quote]
 ]);
}
