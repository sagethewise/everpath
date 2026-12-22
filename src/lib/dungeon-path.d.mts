export type DungeonTab='location'|'overview'|'quests'|'strategy'|'bosses'|'trash'|'prep';
export function dungeonSlug(value:string):string|null;
export function dungeonName(slug:string):string|null;
export function dungeonPath(value:string,tab?:DungeonTab):string;
export function dungeonRoute(path:string):string|null;
export function dungeonMeta(name:string):Record<'en'|'tr'|'de',[string,string]>;
