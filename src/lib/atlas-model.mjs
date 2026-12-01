export const JOURNAL_KEY = 'everpath:field-journal:v1';
export const normalizeAtlas = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export function hasAtlasCoordinates(entry, zone) {
  return normalizeAtlas(entry.zone) === normalizeAtlas(zone) &&
    typeof entry.x === 'number' && typeof entry.y === 'number' &&
    Number.isFinite(entry.x) && Number.isFinite(entry.y) &&
    entry.x >= 0 && entry.x <= 100 && entry.y >= 0 && entry.y <= 100;
}
const kinds = new Set(['quest', 'npc', 'resource', 'pet', 'mount', 'recipe', 'zone', 'instance']);
export function validateJournal(raw) {
  if (!raw || raw.format !== 'everpath-field-journal' || raw.version !== 1 || !Array.isArray(raw.entries) || raw.entries.length > 500) throw Error('Choose an Everpath field journal (version 1, up to 500 entries).');
  const ids = new Set();
  return raw.entries.map(entry => {
    if (!entry || !kinds.has(entry.kind) || typeof entry.id !== 'string' || !entry.id || entry.id.length > 250 || ids.has(entry.id) || typeof entry.name !== 'string' || !entry.name.trim() || entry.name.length > 200 || typeof entry.zone !== 'string' || entry.zone.length > 100 || typeof entry.note !== 'string' || entry.note.length > 2000 || !['planned', 'visited'].includes(entry.status)) throw Error('The journal contains invalid or duplicate entries. Your current journal has been kept.');
    ids.add(entry.id);
    // Keep data only. Imported URLs, markup and coordinates are never trusted.
    return {id:entry.id, kind:entry.kind, name:entry.name, zone:entry.zone, note:entry.note, status:entry.status};
  });
}
export function mergeJournal(current, incoming) {
  const entries = new Map(current.map(e => [e.id, e]));
  for (const entry of incoming) if (!entries.has(entry.id)) entries.set(entry.id, entry);
  if (entries.size > 500) throw Error('The merged journal would exceed 500 entries. Export or remove some entries first.');
  return [...entries.values()];
}

export function visibleAtlasPins(entries,zone,selectedId){return entries.filter(e=>hasAtlasCoordinates(e,zone)&&(!selectedId||e.id===selectedId));}

/** Keep reported gathering positions together; never derive a position from a count. */
export function atlasPositionPins(entries,zone,selectedId){
 const pins=[];for(const entry of entries){if(selectedId&&entry.id!==selectedId)continue;
  if(Array.isArray(entry.positions)&&entry.positions.length){const seen=new Set();for(const [i,p]of entry.positions.entries()){if(!hasAtlasCoordinates(p,zone))continue;const key=`${p.x}:${p.y}`;if(seen.has(key))continue;seen.add(key);pins.push({...entry,...p,id:`${entry.id}:spot:${i}`,ownerId:entry.id});if(pins.length>=500)return pins}}
  else if(hasAtlasCoordinates(entry,zone))pins.push(entry);
  if(pins.length>=500)break;
 }return pins;
}
