import {AtlasItemDetails} from './AtlasItemDetails';
import {normalizeAtlas} from '../lib/atlas-model.mjs';
import type {AtlasEntry,AtlasZone} from '../data/atlas';
import type {GatheringZone,SkillRange} from '../data/atlas-details';
import {ItemList} from './AtlasDetailParts';
export function GatheringSuggestions({ranges,skill,zones,onZone}:{ranges:SkillRange[];skill:number;zones:AtlasZone[];onZone:(name:string)=>void}){
 const matching=ranges.filter(r=>(r.min===null||skill>=r.min)&&(r.max===null||skill<=r.max));
 return <details className="ep-atlas-detail-block ep-detail-tool"><summary>Suggested zones for skill {skill}</summary>{matching.length?matching.map((r,i)=><div key={i}><small>Skill {r.min??'?'}–{r.max??'?'}</small><div className="ep-detail-chips">{r.zones.map(name=>{const zone=zones.find(z=>normalizeAtlas(z.name)===normalizeAtlas(name));return zone?<button key={name} onClick={()=>onZone(zone.name)}>{zone.name}</button>:<span key={name}>{name} · map unavailable</span>})}</div>{r.notes&&<p>{r.notes}</p>}</div>):<p>No recommendation for this skill was returned. This does not mean there is nowhere to gather.</p>}<small>Recommendations follow the source's skill ranges; reference counts can differ in Forever.</small></details>;
}
export function GatheringZoneSummary({zone,profession}:{zone:GatheringZone|undefined;profession:string}){
 if(!zone||!['fishing','skinning'].includes(profession))return null;
 return <details className="ep-atlas-detail-block ep-detail-tool"><summary>{profession==='fishing'?'Fishing waters':'Skinning wildlife'} · {zone.name}</summary>
  <p>{zone.minSkill!==null?`Zone skill: ${zone.minSkill}${zone.maxSkill!=null?`–${zone.maxSkill}`:''}`:'Zone skill not reported'}{zone.noEscapeSkill!=null?` · No-escape fishing skill: ${zone.noEscapeSkill}`:''}</p>
  {zone.levels&&<p>Creature levels: {zone.levels.min??'?'}–{zone.levels.max??'?'}</p>}
  {zone.loot?.length?<><h4>Zone catches / materials</h4><ItemList items={zone.loot}/></>:null}
  {!!zone.pools?.length&&<><h4>Reported pools</h4><ul className="ep-detail-list">{zone.pools.map((p,i)=><li key={i}><strong>{p.name}</strong>{p.products.length>0&&<ItemList items={p.products}/>}</li>)}</ul></>}
  <small>{zone.source}</small>
 </details>;
}
export function GatheringDetails({entry,skill}:{entry:AtlasEntry;skill:number}){
 const info=entry.gathering;
 return <section className="ep-atlas-detail-block" aria-label="Gathering details"><h3>{info?.type==='beasts'?'Skinning creature':info?.type==='pools'?'Fishing pool':'Gathering details'}</h3>
  <p>{info?.skillScope==='zone'?'Zone':'Required'} {entry.profession} skill: {entry.skill??'not reported'} · Your skill: {skill}</p>
  {info?.levels&&<p>Creature levels: {info.levels.min??'?'}–{info.levels.max??'?'}</p>}
  {!!info?.products?.length&&<><h4>{info.type==='beasts'?'Materials from this creature':'Also yields'}</h4><ItemList items={info.products} renderName={i=><AtlasItemDetails id={i.id} name={i.name}/>}/></>}
  <p>{entry.referenceCount!=null?`${entry.referenceCount} reference spots in ${entry.zone}`:'Zone association reported by the source'}</p><small>Counts are not exact spawn coordinates. Reference density can differ in Forever.</small>{entry.positions?.some(p=>p.positionKind==='search-area')&&<><h4>Suggested gathering areas</h4><ul className="ep-detail-list">{entry.positions.filter(p=>p.positionKind==='search-area'&&p.zone===entry.zone).map((p,i)=><li key={i}>{p.x.toFixed(1)}, {p.y.toFixed(1)}</li>)}</ul><small>Start around these reference locations; herbs may be anywhere nearby or unavailable at the time of visit.</small></>}
  <details><summary>Sources and coverage</summary>{[...new Set([...(entry.positions??[]).map(p=>p.source).filter((s):s is string=>typeof s==='string'&&s.startsWith('https://')),entry.profession==='herbalism'?'https://foreverdb.net/profession/herbalism/nodes':entry.profession==='mining'?'https://foreverdb.net/profession/mining/nodes':`https://foreverdb.net/profession/${entry.profession}`])].map(url=><p key={url}><a href={url} target="_blank" rel="noreferrer">{new URL(url).hostname}</a></p>)}</details>
 </section>;
}
