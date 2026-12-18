// Columnar transport for the browser; original imported records remain untouched.
export function packRecipeCatalog(source){
 const strings=[],ids=new Map();
 const str=value=>{if(typeof value!=='string')throw Error('Unexpected recipe string');if(!ids.has(value)){ids.set(value,strings.length);strings.push(value)}return ids.get(value)};
 const {recipes,...metadata}=source;
 const rows=recipes.map(({id,name,professionId,tierId,tierName,category,status,materialsStatus,reagents,skillRequirement,craftedItemId,...extra})=>{
  if(Object.keys(extra).length)throw Error('Unreviewed recipe fields: '+Object.keys(extra).join(','));
  return [id,str(name),professionId,tierId,str(tierName),str(category),str(status),str(materialsStatus),reagents.map(({itemId,name,quantity,...rest})=>{if(Object.keys(rest).length)throw Error('Unreviewed reagent fields');return [itemId,str(name),quantity]}),skillRequirement,craftedItemId];
 });
 return {metadata,strings,rows};
}
export function unpackRecipeCatalog({metadata,strings,rows}){
 return {...metadata,recipes:rows.map(([id,name,professionId,tierId,tierName,category,status,materialsStatus,reagents,skillRequirement,craftedItemId])=>({id,name:strings[name],professionId,tierId,tierName:strings[tierName],category:strings[category],status:strings[status],materialsStatus:strings[materialsStatus],reagents:reagents.map(([itemId,name,quantity])=>({itemId,name:strings[name],quantity})),skillRequirement,craftedItemId}))};
}
