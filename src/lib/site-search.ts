export type SearchDestination={kind:'recipe'|'material'|'pet'|'mount'|'profession'|'page'|'quest'|'npc'|'spell'|'item'|'dungeon'|'raid';name:string;id:number;query:string;professionId?:number;href?:string;archiveKey?:string;page:'home'|'class-journal'|'professions'|'pets'|'mounts'|'story'|'atlas'|'gathering'|'dungeons'|'workshop'|'item-catalogue'|'quest-catalogue'|'spell-catalogue'};
const KEY='everpath:site-search-pending:v1';
export function normalizedSearch(value:string){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().trim();}
export function matchesSearch(name:string,query:string){return normalizedSearch(name).includes(normalizedSearch(query));}
export function saveSearchDestination(value:SearchDestination){try{sessionStorage.setItem(KEY,JSON.stringify(value));}catch{}}
export function consumeSearchDestination(page:SearchDestination['page']){try{const raw=sessionStorage.getItem(KEY);if(!raw)return null;const val=JSON.parse(raw) as SearchDestination;if(val.page!==page)return null;sessionStorage.removeItem(KEY);return val;}catch{return null;}}
export const SEARCH_EVENT='everpath:site-search';
