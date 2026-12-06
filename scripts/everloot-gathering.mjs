import {createEverlootClient} from './everloot-client.mjs';
const kinds={skinning:'npc',herbalism:'object',mining:'object',fishing:'object'};
const key=v=>String(v??'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const validId=v=>Number.isSafeInteger(v)&&v>0;
export function normalizeEverlootHits(response,{profession,name,gameId=null}){
 const kind=kinds[profession];if(!kind)throw Error('Unsupported gathering profession');
 const hits=Array.isArray(response?.answer?.hits)?response.answer.hits:[];
 return hits.filter(h=>h&&h.kind===kind&&key(h.name)===key(name)&&validId(h.gameId)&&(gameId===null||h.gameId===gameId)).map(h=>({
  profession,name:h.name,gameId:h.gameId,kind,gameVersion:h.gameVersion??null,sourceKind:h.sourceKind??null,sourceId:h.sourceId??null,sourceUrl:typeof h.sourceUrl==='string'&&h.sourceUrl.startsWith('https://')?h.sourceUrl:response.sourceUrl,providerUrl:response.sourceUrl,licence:h.licence??response.licence??null,credit:response.credit??null,observedAt:h.observed?.asOf??null,retrievedAt:h.retrievedAt??response.retrievedAt,publicationStatus:'review-required'
 }));
}
export function createEverlootGatheringService({lookup=createEverlootClient()}={}){
 return async function stage({profession,name,gameId=null}){
  const kind=kinds[profession];if(!kind||typeof name!=='string'||!name.trim()||name.length>180||(gameId!==null&&!validId(gameId)))throw Error('Invalid gathering entity');
  const response=await lookup('get_by_name',{name,kind});
  const candidates=normalizeEverlootHits(response,{profession,name,gameId});
  const result={profession,name,status:candidates.length===1?'candidate':candidates.length?'ambiguous':'not-found',candidates,positions:[],publicationStatus:'review-required'};
  if(profession==='skinning'&&candidates.length===1){
   const detail=await lookup('npc_page',{npcId:candidates[0].gameId});
   const page=detail.answer?.page;
   if(page?.npcId===candidates[0].gameId){
    result.reportedPinCount=Array.isArray(page.pins)?page.pins.length:0;
    result.detailSource=detail.sourceUrl;
    result.dataAsOf=detail.answer?.dataAsOf??null;
   }
  }
  // Do not infer coordinates, skinning loot, zone membership or skill from a name match.
  // Nonempty pins require a separately validated coordinate/evidence schema before publication.
  return result;
 };
}
