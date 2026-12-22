import names from '../data/instance-names.json' with {type:'json'};
const key=v=>String(v).toLowerCase().replace(/^the[\s-]+/,'').replace(/[^a-z0-9]/g,'');
const slugs=new Map(Object.entries(names).flatMap(([slug,name])=>[[key(slug),slug],[key(name),slug]]));
// The guide archive uses the other common name.
slugs.set(key('Stormwind Stockade'),'stockade');
/** Address part of a dungeon, raid or wing, found by its name or slug. */
export const dungeonSlug=value=>slugs.get(key(value))??null;
export const dungeonName=slug=>Object.hasOwn(names,slug)?names[slug]:null;
/** Page of one dungeon, optionally with a journal tab open. An unknown name searches the list instead. */
export function dungeonPath(value,tab){
 const slug=dungeonSlug(value);
 return slug?'/dungeons/'+slug+(tab?'?tab='+tab:''):'/dungeons?'+new URLSearchParams({instance:String(value)});
}
/** The slug in a /dungeons/deadmines address. */
export const dungeonRoute=path=>/^\/dungeons\/([a-z0-9-]+)$/.exec(path)?.[1]??null;
export const dungeonMeta=name=>({
 en:[`${name}: bosses, loot and quests`,`${name} in WoW Forever: boss strategy, loot, quests to prepare and where to find the entrance.`],
 tr:[`${name}: bosslar, ganimet ve görevler`,`WoW Forever’da ${name}: boss taktikleri, ganimetler, hazırlanacak görevler ve giriş konumu.`],
 de:[`${name}: Bosse, Beute und Quests`,`${name} in WoW Forever: Bosstaktiken, Beute, vorzubereitende Quests und der Standort des Eingangs.`]
});
