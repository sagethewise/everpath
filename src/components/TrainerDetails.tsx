import {useState} from 'react';
import type {AtlasEntry} from '../data/atlas';
import type {TrainerPage} from '../data/atlas-details';
import {useAtlasLookup} from '../lib/use-atlas-lookup';
import {Copper,LookupState} from './AtlasDetailParts';
const known=new Set(['alchemy','blacksmithing','enchanting','engineering','leatherworking','tailoring','herbalism','mining','skinning','cooking','first-aid','fishing']);
export function TrainerDetails({entry,onRecipe}:{entry:AtlasEntry;onRecipe:(id:number)=>void}){
 const slugs=entry.trainingSlugs?.length?entry.trainingSlugs:(entry.training??[]).map(v=>v.toLowerCase().replace(/\s+/g,'-')).filter(v=>known.has(v));
 const [profession,setProfession]=useState(slugs[0]??''),[open,setOpen]=useState(false),[offset,setOffset]=useState(0);
 const lookup=useAtlasLookup<TrainerPage>('trainer-details',open&&profession&&entry.entityId?{id:entry.entityId,zone:entry.zone,profession,offset}:null),page=lookup.data;
 const ranks=page?.ranks??(slugs.length===1?entry.professionRanks??[]:[]);
 return <section className="ep-atlas-detail-block" aria-label="Trainer lessons"><h3>Trainer lessons</h3>
  {slugs.length>1&&<label className="ep-atlas-field">Profession<select aria-label="Trainer lesson profession" value={profession} onChange={e=>{setProfession(e.target.value);setOffset(0);setOpen(false)}}>{slugs.map(s=><option key={s} value={s}>{s.replace('-',' ')}</option>)}</select></label>}
  {!!ranks.length&&<details><summary>Profession-wide rank requirements</summary><ul className="ep-detail-list">{ranks.map((r,i)=><li key={`${r.name}:${i}`}><strong>{r.name||'Unnamed rank'}</strong><small>{r.minSkill!==null?`From skill ${r.minSkill}`:'Required skill not reported'}{r.skillCap!==null?` · Skill cap ${r.skillCap}`:''}{r.requiredLevel!==null?` · Character level ${r.requiredLevel}`:''}</small>{r.costCopper!==null&&<small>Reported cost: <Copper value={r.costCopper}/></small>}</li>)}</ul><small>These are profession-wide requirements. Specific lessons are matched below to this trainer.</small></details>}
  {profession&&entry.entityId&&!open&&<button onClick={()=>setOpen(true)}>Find recipes taught by this trainer</button>}
  <LookupState loading={lookup.loading} error={lookup.error} retry={lookup.retry}/>
  {page&&<><p>{page.recipes.length} trainer matches in recipe records {page.scanned===offset?'none':`${offset+1}–${page.scanned}`}{page.total!==null?` of ${page.total}`:''}.</p><ul className="ep-detail-links">{page.recipes.map(r=><li key={r.id}><button onClick={()=>onRecipe(r.id)}>{r.name}</button><small>{r.skill!==null?`Skill ${r.skill}`:'Skill not reported'}{r.costCopper!==null?<> · <Copper value={r.costCopper}/></>:''}</small><small>{r.seenInForever?'Observed in Forever':r.source}</small></li>)}</ul>{!page.recipes.length&&<p>No matching lessons in this page. Other pages may contain more.</p>}<div className="ep-detail-pagination"><button disabled={offset===0} onClick={()=>setOffset(v=>Math.max(0,v-100))}>Previous page</button><button disabled={page.nextOffset===null} onClick={()=>setOffset(page.nextOffset!)}>Search next 100 recipes</button></div><a href={page.sourceUrl} target="_blank" rel="noreferrer">Profession source ↗</a></>}
  {!profession&&<p>No specific profession was reported for this trainer.</p>}
 </section>;
}
