import {projectWingCatalogue} from './dungeon-wings.mjs';
/** Current playable Forever raid policy. Public catalog rows never fabricate API IDs. */
const norm=s=>String(s??'').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^the(?=barrow|hall|drowned|shaper)/,'');
const raidNames=new Set(['barrowdeeps','hyjalsummit','onyxiaslair']);
function key(row){let n=norm(row.name);if(n==='onyxia')return 'onyxiaslair';if(n==='hallofthanes')return 'hallofthanes';if(n==='stockade'||n==='thestockade'||n==='stormwindstockades')return 'stormwindstockade';if(n==='thedeadmines')return 'deadmines';if(n==='templeofatalhakkar'||n==='thetempleofatalhakkar')return 'sunkentemple';return n}
function covered(ref,live){const k=key(ref),n=key(live);return k===n||(ref.kind==='dungeon'&&['scarletmonastery','blackrockspire','diremaul','maraudon','stratholme','blackrockdepths'].includes(k)&&n.startsWith(k))}
export function scopeForeverJournal(live,refs){
 const rows=[];const seen=new Set();
 for(const row of live){const k=key(row),knownRaid=raidNames.has(k),knownDungeon=refs.some(r=>r.kind==='dungeon'&&covered(r,row));if(!knownRaid&&!knownDungeon&&row.kind!=='dungeon')continue;
 if(!knownRaid&&(row.kind==='raid'||(row.capacity!==null&&row.capacity>10&&!knownDungeon)))continue;
 const ref=refs.find(r=>r.kind==='raid'&&key(r)===k);
 const safe=knownRaid?{...row,name:ref?.name??row.name,kind:'raid',capacity:ref?.capacity??row.capacity,minLevel:60,maxLevel:60}:knownDungeon?{...row,kind:'dungeon'}:row;
 const uid=knownRaid?k:row.id??k;if(seen.has(uid))continue;seen.add(uid);rows.push(safe)}
 const missing=refs.filter(r=>!rows.some(v=>covered(r,v)));
 return {instances:projectWingCatalogue([...rows,...missing]),referenceCount:missing.length};
}
