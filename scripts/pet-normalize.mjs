import {collectionFields} from './collection-fields.mjs';
/** Source-aware normalization; never fabricates pet acquisition or coordinates. */
const text=x=>typeof x==='string'?x.trim().slice(0,500):'';
export function resolvePetMedia(body){
 const assets=Array.isArray(body?.assets)?body.assets:[];
 for(const asset of assets){
  const u=asset?.value;
  if(typeof u==='string' && /^https:\/\/[^\s]+$/i.test(u))return u;
 }
 return null;
}
export function normalizePet(index,detail,mediaUrl){
 const fields=collectionFields(index,detail);
 return {id:index.id,name:index.name,imageUrl:mediaUrl,source:fields?.source??null,zone:fields?.zone??null,description:fields?.description??null,sourceType:fields?.sourceType??null,sourceDescription:fields?.sourceDescription??null,itemId:fields?.itemId??null,requirements:fields?.requirements??null,verifiedDetail:Boolean(fields),provenance:'Blizzard Game Data API',companionEligibility:'unverified'};
}
