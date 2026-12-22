import {useEffect,useState} from 'react';
import {Pickaxe,Store} from 'lucide-react';
import {localAtlasZones} from '../data/atlas';
import {useTranslation} from '../lib/language';
import {materialLeads} from '../lib/material-leads';
import {dungeonPath} from '../lib/dungeon-path.mjs';
import {useNpcPlaces,type NpcPlace} from '../lib/use-npc-places';
import {RecordCard,RecordCards} from './RecordCard';
export type ItemSource={kind:'vendor'|'gathering'|'addon';name:string;zone:string;evidence:string;profession:string|null;sourceId:number|null;place?:NpcPlace|null};
/** A spot in the world opens on the map, a dungeon opens its own page. */
export function placeLink(place:{zone:string|null;instance?:string|null}|null|undefined,name:string){
 if(place?.instance)return dungeonPath(place.instance);
 const zone=place?.zone&&localAtlasZones.find(z=>z.name.toLowerCase()===place.zone!.toLowerCase());
 return zone?'/atlas?'+new URLSearchParams({mode:'npcs',zone:zone.name,q:name}):undefined;
}
export const placeText=(place:NpcPlace|null|undefined)=>place?[place.instance||place.zone,place.x!==null&&place.y!==null&&place.x+', '+place.y].filter(Boolean).join(' · '):null;
/** Vendors and gathering places of an item. Shown only when the archive has something. */
export function ItemSources({id,name,saved}:{id:number;name:string;saved?:ItemSource[]}){
 const t=useTranslation(),[loaded,setLoaded]=useState<ItemSource[]|null>(null);
 useEffect(()=>{if(saved)return;const ac=new AbortController();setLoaded(null);
  fetch('/__everpath/recipe-item-sources',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,name}),signal:ac.signal}).then(async r=>{if(!r.ok)throw Error('Archive unavailable');return r.json() as Promise<{sources:ItemSource[]}>}).then(r=>{if(!ac.signal.aborted&&Array.isArray(r.sources))setLoaded(r.sources)}).catch(()=>{/* An optional section: without an answer it stays hidden. */});
  return()=>ac.abort();
 },[id,name,saved]);
 const sources=saved??loaded;
 const places=useNpcPlaces((sources??[]).filter(s=>s.kind==='vendor'&&s.sourceId!==null&&s.place===undefined).map(s=>({id:s.sourceId!,zone:s.zone})));
 if(!sources)return null;
 const local=sources.length?[]:materialLeads(id).slice(0,12);
 if(!sources.length&&!local.length)return null;
 const evidence=(s:ItemSource)=>s.evidence==='vendor_listing'?t('Vendor, stock not confirmed','Satıcı, stok doğrulanmadı','Händler, Bestand nicht bestätigt'):s.evidence==='catch_observation'?t('Caught here','Burada yakalandı','Hier gefangen'):s.evidence==='loot_window_context'?t('Player observation, not verified','Oyuncu gözlemi, doğrulanmadı','Spielerbeobachtung, nicht bestätigt'):t('Gathering reference','Toplama referansı','Sammelreferenz');
 const href=(s:ItemSource)=>{
  if(s.kind==='vendor')return placeLink({zone:s.zone},s.name);
  const zone=localAtlasZones.find(z=>z.name.toLowerCase()===s.zone.toLowerCase());
  return zone&&s.kind!=='addon'?'/atlas?'+new URLSearchParams({mode:'gathering',zone:zone.name,profession:s.profession??''}):undefined;
 };
 return <section className="ep-record-section"><h2>{t('Where to find','Nereden bulunur','Bezugsorte')}</h2><RecordCards>
  {sources.map((s,i)=><RecordCard key={i} href={href(s)} icon={s.kind==='vendor'?<Store size={22}/>:<Pickaxe size={22}/>} name={s.name} meta={[placeText(s.place??(s.sourceId!==null?places[s.sourceId]:null))||s.zone,evidence(s)]}/>)}
  {local.map((l,i)=><RecordCard key={'local-'+i} href={'/atlas?'+new URLSearchParams({mode:'gathering',profession:l.profession,zone:l.zone})} icon={<Pickaxe size={22}/>} name={l.name} meta={[l.zone,l.profession,l.skill!==null&&t('Skill','Beceri','Fertigkeit')+' '+l.skill]}/>)}
 </RecordCards></section>;
}
