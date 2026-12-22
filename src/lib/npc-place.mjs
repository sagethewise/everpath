/** The most useful saved location of an NPC: in the wanted zone when given, with coordinates before without. */
export function npcPlace(npc,zone){
 const all=(npc?.locations??[]).filter(l=>!zone||l.zone?.toLowerCase()===zone.toLowerCase());
 return all.find(l=>l.instance)??all.find(l=>l.x!==null&&l.y!==null)??all[0]??null;
}
