/** Published zone recommendations, not in-game zone restrictions or gathering skill requirements.
 * Source: https://foreverdb.net/zones (build 1.60.1.70938, checked 2026-11-13).
 * Blizzard labels only the Zephras Isle range; others are ForeverDB estimates derived
 * from quest/creature level information, including Classic records where noted.
 * Do not describe these as verified gathering requirements.
 */
export type ZoneLevel = { min:number; max:number; provenance:'blizzard'|'derived' };
export const zoneLevelReference={url:'https://foreverdb.net/zones',checkedAt:'2026-11-13',build:'1.60.1.70938'};
const capitalCities=new Set(['darnassus','ironforge','orgrimmar','stormwindcity','thunderbluff','undercity']);
export const zoneLevels:Record<string,ZoneLevel> = {
  zephrasisle: {min:1,max:12,provenance:'blizzard'},
  elwynnforest: {min:2,max:10,provenance:'derived'},
  dunmorogh: {min:3,max:10,provenance:'derived'},
  durotar: {min:3,max:9,provenance:'derived'},
  mulgore: {min:3,max:10,provenance:'derived'},
  teldrassil: {min:4,max:10,provenance:'derived'},
  tirisfalglades: {min:4,max:11,provenance:'derived'},
  westfall: {min:10,max:17,provenance:'derived'},
  lochmodan: {min:11,max:18,provenance:'derived'},
  silverpineforest: {min:11,max:20,provenance:'derived'},
  darkshore: {min:12,max:19,provenance:'derived'},
  thebarrens: {min:13,max:21,provenance:'derived'},
  redridgemountains: {min:15,max:26,provenance:'derived'},
  stonetalonmountains: {min:18,max:27,provenance:'derived'},
  ashenvale: {min:20,max:29,provenance:'derived'},
  duskwood: {min:20,max:30,provenance:'derived'},
  wetlands: {min:22,max:30,provenance:'derived'},
  hillsbradfoothills: {min:22,max:32,provenance:'derived'},
  thousandneedles: {min:26,max:35,provenance:'derived'},
  alteracmountains: {min:31,max:40,provenance:'derived'},
  desolace: {min:33,max:39,provenance:'derived'},
  stranglethornvale: {min:33,max:46,provenance:'derived'},
  arathihighlands: {min:33,max:40,provenance:'derived'},
  dustwallowmarsh: {min:35,max:43,provenance:'derived'},
  swampofsorrows: {min:35,max:44,provenance:'derived'},
  badlands: {min:37,max:43,provenance:'derived'},
  feralas: {min:43,max:50,provenance:'derived'},
  thehinterlands: {min:43,max:50,provenance:'derived'},
  tanaris: {min:44,max:50,provenance:'derived'},
  blastedlands: {min:47,max:59,provenance:'derived'},
  searinggorge: {min:47,max:50,provenance:'derived'},
  azshara: {min:50,max:57,provenance:'derived'},
  moonglade: {min:51,max:60,provenance:'derived'},
  ungorocrater: {min:51,max:55,provenance:'derived'},
  burningsteppes: {min:52,max:59,provenance:'derived'},
  felwood: {min:52,max:55,provenance:'derived'},
  westernplaguelands: {min:53,max:59,provenance:'derived'},
  winterspring: {min:53,max:60,provenance:'derived'},
  easternplaguelands: {min:55,max:60,provenance:'derived'},
  deadwindpass: {min:56,max:60,provenance:'derived'},
  silithus: {min:57,max:60,provenance:'derived'},
};
export function getZoneLevel(name:string):ZoneLevel|undefined {return zoneLevels[name.toLowerCase().replace(/[^a-z0-9]/g,'')];}
type Translate=(en:string,tr:string,de:string)=>string;
export const isCapitalCity=(name:string)=>capitalCities.has(name.toLowerCase().replace(/[^a-z0-9]/g,''));
export function zoneLevelLabel(name:string,t:Translate=en=>en):string {
 const range=getZoneLevel(name);
 return range?t(`Levels ${range.min}–${range.max}`,`Seviye ${range.min}–${range.max}`,`Stufe ${range.min}–${range.max}`):isCapitalCity(name)?t('Capital city','Başkent','Hauptstadt'):t('Levels unknown','Seviye bilinmiyor','Stufe unbekannt');
}
export function zoneLevelNote(name:string,t:Translate=en=>en):string {
 const range=getZoneLevel(name);
 if(!range)return isCapitalCity(name)?t('City services · no adventuring level range assigned.','Şehir hizmetleri · belirlenmiş bir seviye aralığı yok.','Stadtdienste · kein Stufenbereich festgelegt.'):t('No published character-level range in the saved reference.','Kayıtlarda bu bölge için seviye aralığı yok.','In den Daten ist kein Stufenbereich angegeben.');
 const note=t('suggested character levels, not an entry requirement.','önerilen karakter seviyesidir, giriş şartı değildir.','empfohlene Charakterstufen, keine Zugangsvoraussetzung.');
 return `${range.provenance==='blizzard'?t('Blizzard-published range','Blizzard’ın yayımladığı aralık','Von Blizzard veröffentlichter Bereich'):t('ForeverDB estimate from quests and creatures','Görev ve yaratıklardan ForeverDB tahmini','ForeverDB-Schätzung aus Quests und Kreaturen')} · ${note}`;
}
