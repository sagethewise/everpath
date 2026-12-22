import {dungeonPath} from './dungeon-path.mjs';
/** Moves older addresses to their current page. */
export function normalizeAtlasHash(hash){
 const [path,query='']=String(hash).split('?');if(path==='#/atlas'){const params=new URLSearchParams(query);if(params.get('mode')==='instances'){const name=params.get('q');return '#'+(name?dungeonPath(name):'/dungeons')}}
 if(path==='#/dungeons'){const name=new URLSearchParams(query).get('instance');if(name)return '#'+dungeonPath(name)}
 if(path!=='#/gathering')return hash;
 const params=new URLSearchParams(query);params.set('mode','gathering');return `#/atlas?${params}`;
}
