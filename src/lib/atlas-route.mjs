export function normalizeAtlasHash(hash){
 const [path,query='']=String(hash).split('?');if(path!=='#/gathering')return hash;
 const params=new URLSearchParams(query);params.set('mode','gathering');return `#/atlas?${params}`;
}
