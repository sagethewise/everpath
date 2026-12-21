export function normalizeAtlasHash(hash){
 const [path,query='']=String(hash).split('?');if(path==='#/atlas'){const params=new URLSearchParams(query);if(params.get('mode')==='instances'){const name=params.get('q');return '#/dungeons'+(name?'?'+new URLSearchParams({instance:name}):'')}}if(path!=='#/gathering')return hash;
 const params=new URLSearchParams(query);params.set('mode','gathering');return `#/atlas?${params}`;
}
