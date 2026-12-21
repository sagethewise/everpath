import {createJourneyService} from './journey-service.mjs';
import {createInstanceAccessService} from './instance-access-service.mjs';
import {createNpcCatalogueService} from './npc-catalogue-service.mjs';
import {createProviderArchiveReader} from './provider-archive-reader.mjs';
import {createQuestCatalogueService} from './quest-catalogue-service.mjs';
/** Shared service registry for the production API. Catalogs and provider keys remain server-side. */
import {createZoneRepository,createZoneNpcService,createZoneQuestService,createVendorService} from './zone-npcs.mjs';
import {createAtlasDetailsService} from './atlas-details.mjs';
import {createWorldAtlasService} from './world-atlas.mjs';
import {createGatheringService} from './gathering-atlas.mjs';
import {createAcquisitionService} from './collection-acquisition.mjs';
import {createCollectionService} from './collection-source.mjs';
import {createMountMediaService} from './mount-media.mjs';
import {createRecipeItemService} from './recipe-item-service.mjs';
import {createRecipeAtlasService} from './recipe-atlas-service.mjs';
import {createArchivedRecipeService} from './recipe-archive-service.mjs';
import {createProfessionSkillsService} from './foreverdb-live.mjs';
import {createAuctionExplorerService} from './auction-explorer.mjs';
import {createQuoteService} from './ah-live-quote.mjs';
import {cumulativeRoutes} from './data-completeness.mjs';
import {createItemMediaService} from './item-media.mjs';
import {foreverFetch} from './forever-budget.mjs';
import {createWorkshopClassService} from './workshop-class.mjs';
import {createSyncProgressService} from './sync-progress.mjs';
import {createItemCatalogueService} from './item-catalogue-service.mjs';
import {createCatalogueServices} from './catalogue-service.mjs';
import {createQuestArchive} from './quest-archive.mjs';
import {createArchiveSearch} from './archive-search.mjs';
import {createSharedGuideService} from './shared-instance-guides.mjs';
export function createServerRoutes({env=process.env,fetchImpl=foreverFetch,projectRoot=process.cwd()}={}){
 const options={env,fetchImpl,archiveReader:createProviderArchiveReader({env})},repository=createZoneRepository(options);
 const npcs=createZoneNpcService({...options,repository}),quests=createZoneQuestService({...options,repository}),vendor=createVendorService(options);
 const details=createAtlasDetailsService(options),world=createWorldAtlasService(options),gathering=createGatheringService(options);
 const acquisition=createAcquisitionService(options),collections=createCollectionService({...options,acquisition});
 const media=createMountMediaService({...options,loadCatalog:()=>collections.catalog({kind:'mount'})});
 const auction=createAuctionExplorerService({...options,projectRoot}),quotes=createQuoteService({env,fetcher:fetchImpl});
 const cumulative=cumulativeRoutes({env,fetchImpl,npcs,quests,vendor,trainers:world.trainers,quest:details.quest,gathering});
 const items=createItemCatalogueService({rpc:createQuestArchive({env}).rpc});
 const catalogue=createCatalogueServices({rpc:createQuestArchive({env}).rpc});
 const questCatalogue=createQuestCatalogueService({rpc:createQuestArchive({env}).rpc});
 const npcCatalogue=createNpcCatalogueService({rpc:createQuestArchive({env}).rpc});
 return new Map([
  ['journey-quests',createJourneyService({rpc:createQuestArchive({env}).rpc})],['class-journal',catalogue.classJournal],['quest-reputation',catalogue.questReputation],['reputation-catalogue',catalogue.reputation],['reputation-detail',catalogue.reputationDetail],['quest-catalogue',questCatalogue.page],['quest-catalogue-detail',questCatalogue.detail],
  ['npc-catalogue',npcCatalogue.page],['npc-catalogue-detail',npcCatalogue.detail],['item-catalogue',items.page],['item-catalogue-detail',items.detail],
  ['recipe-item-sources',createRecipeItemService({rpc:createQuestArchive({env}).rpc})],['recipe-atlas-sources',createRecipeAtlasService({rpc:createQuestArchive({env}).rpc})],['spell-catalogue',catalogue.spells],['profession-recipe-catalogue',catalogue.professions],
  ['archive-search',createArchiveSearch({env})],
  ['sync-progress',createSyncProgressService({env})],
  ['workshop-class',createWorkshopClassService({...options,preferArchive:true})],
  ['zone-npcs',cumulative.npcs],['zone-quests',cumulative.quests],['vendor',cumulative.vendor],
  ['quest-detail',cumulative.quest],['trainer-details',details.trainer],['world-updates',details.changes],['item-details',details.item],['merchants-favor',details.favor],
  ['trainers',cumulative.trainers],['instance-guide',createSharedGuideService(options)],['instance-access',createInstanceAccessService({rpc:createQuestArchive({env}).rpc})],['instances',world.instances],['gathering',cumulative.gathering],['travel',cumulative.travel],['hunter-pets',cumulative.hunterPets],['coverage',cumulative.coverage],['observed-trainer',cumulative.observedTrainer],
  ['acquisition',acquisition],['collection-catalog',collections.catalog],['collection-source',collections.source],['mount-media',media],
  ['foreverdb-recipe',createArchivedRecipeService({rpc:createQuestArchive({env}).rpc})],['profession-skills',createProfessionSkillsService(options)],['item-media',createItemMediaService(options)],['ah-explorer',auction.handle],['ah-quote',quotes.quote]
 ]);
}
