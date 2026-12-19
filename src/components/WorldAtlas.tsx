import {useEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import {Compass,Search,MapPin,ArrowRight} from 'lucide-react';
import navigation from '../data/world-navigation.json';
import {getZoneLevel,zoneLevelLabel,zoneLevelNote,zoneLevelReference} from '../data/zone-levels';
import type {AtlasZone} from '../data/atlas';
import './world-atlas.css';
import {WORLD_CROPS as crops,worldPinPosition} from '../lib/world-navigation.mjs';

type Props={scope:string;zones:AtlasZone[];onScope:(v:string)=>void;onExplore:(v:string)=>void};

export function WorldAtlas({scope,zones,onScope,onExplore}:Props){
 const [query,setQuery]=useState(''),[ready,setReady]=useState(false),[failed,setFailed]=useState(false);
 const [hovered,setHovered]=useState<string|null>(null),[focused,setFocused]=useState<string|null>(null),[dismissed,setDismissed]=useState<string|null>(null);
 const activePin=focused??hovered;
 const artwork=useRef<HTMLImageElement>(null);
 useEffect(()=>{const image=artwork.current;if(!image)return; if(image.getAttribute('src')!==navigation.imagePath)image.src=navigation.imagePath;if(image.complete&&image.naturalWidth>0)setReady(true)},[]);
 const crop=crops[scope]??crops.Azeroth;
 const shown=useMemo(()=>zones.filter(z=>(scope==='Azeroth'||z.continent===scope)&&z.name.toLowerCase().includes(query.trim().toLowerCase())),[zones,scope,query]);
 const shownNames=new Set(shown.map(z=>z.name));
 const pins=navigation.pins.filter(p=>shownNames.has(p.name));
 const islands=zones.filter(z=>z.continent==='Other regions'&&z.name.toLowerCase().includes(query.trim().toLowerCase()));
 const aspect=navigation.width*crop.width/(navigation.height*crop.height);
 return <section className="ep-world-atlas" aria-label="Azeroth region navigator">
  <aside className="ep-atlas-sidebar">
   <div className="ep-explore-sidebar-title"><h2>Choose your next chapter</h2><Compass size={19}/></div>
   <label className="ep-atlas-field">Zone<select aria-label="Atlas zone" value={scope} onChange={e=>{const v=e.target.value;if(crops[v])onScope(v);else onExplore(v)}}>
    <optgroup label="World & continents">{Object.keys(crops).map(name=><option key={name}>{name}</option>)}</optgroup>
    {['Kalimdor','Eastern Kingdoms','Other regions'].map(c=><optgroup key={c} label={c}>{zones.filter(z=>z.continent===c).map(z=><option key={z.name}>{z.name}</option>)}</optgroup>)}
   </select></label>
   <label className="ep-atlas-search"><Search size={16}/><input aria-label="Search regions" placeholder="Find a region…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
   <p className="ep-explore-muted">Find a level range at a glance. Select a region to open its quests, services and gathering.</p>
   <div className="ep-world-zone-list">{shown.map(z=><button key={z.name} onClick={()=>onExplore(z.name)}>
    <MapPin size={14}/><span><strong>{z.name}</strong><small>{z.continent}</small></span><em>{zoneLevelLabel(z.name)}</em><ArrowRight size={13}/>
   </button>)}{!shown.length&&<p>No matching regions in this continent.</p>}</div>
  </aside>
  <div className="ep-world-main">
   <header className="ep-atlas-map-heading"><span><Compass size={18}/>{scope}</span><div className="ep-explore-actions">{Object.keys(crops).map(name=><button key={name} aria-pressed={scope===name} onClick={()=>onScope(name)}>{name}</button>)}</div></header>
   <div className="ep-world-level-key"><strong>Suggested character levels</strong><span>Numbers = level range · ? = unknown · City = capital</span><a href={zoneLevelReference.url} target="_blank" rel="noreferrer">ForeverDB.net · {zoneLevelReference.checkedAt} ↗</a></div>
   {islands.length>0&&<div className="ep-world-islands" aria-label="Island regions"><span>Island regions</span>{islands.map(z=><button key={z.name} onClick={()=>onExplore(z.name)}><strong>{z.name}</strong><small>{zoneLevelLabel(z.name)}</small><ArrowRight size={14}/></button>)}</div>}
   <div className="ep-world-art-shell" role="region" aria-label={`${scope} level overview; scroll horizontally on small screens`} tabIndex={0} onKeyDown={e=>{if(e.key==='Escape'&&activePin){setDismissed(activePin);e.stopPropagation()}}}>
    <div className="ep-world-art" data-scope={scope} style={{aspectRatio:aspect,'--world-aspect':aspect} as CSSProperties}>
     <img ref={artwork} alt={`${scope} overview map; accessible region levels are also listed alongside`} style={{width:`${10000/crop.width}%`,height:`${10000/crop.height}%`,left:`${-100*crop.x/crop.width}%`,top:`${-100*crop.y/crop.height}%`}} onLoad={()=>setReady(true)} onError={()=>{setFailed(true);setReady(false)}}/>
     {ready&&pins.map(p=>{const level=getZoneLevel(p.name),label=zoneLevelLabel(p.name),position=worldPinPosition(p,scope);return <button key={p.name} className="ep-world-region-pin" data-level-kind={level?(level.max<=20?'early':level.max<=40?'middle':'high'):'unknown'} style={{left:`${position.x}%`,top:`${position.y}%`}} aria-label={`${p.name} · ${label} · Open quests`} aria-describedby={`ep-world-note-${pins.indexOf(p)}`} data-tooltip-open={activePin===p.name&&dismissed!==p.name} onPointerEnter={e=>{if(e.pointerType!=='touch'){setFocused(null);setHovered(p.name);setDismissed(null)}}} onPointerLeave={()=>{setHovered(v=>v===p.name?null:v)}} onFocus={()=>{setHovered(null);setFocused(p.name);setDismissed(null)}} onBlur={()=>{setFocused(v=>v===p.name?null:v)}} onClick={()=>onExplore(p.name)}>
      <span className="ep-world-pin-level">{level?`${level.min}–${level.max}`:label==='Capital city'?'City':'?'}</span><b aria-hidden="true">{p.name} · {label}</b><span id={`ep-world-note-${pins.indexOf(p)}`} className="ep-world-pin-description">{zoneLevelNote(p.name)}</span>
     </button>})}
     {failed&&<p className="ep-world-art-error">The overview image could not load. Choose a region from the list.</p>}
    </div>
   </div>
   <p className="ep-world-level-note">Ranges are guidance, not entry requirements or gathering skill. Most are ForeverDB estimates; Zephras Isle has a Blizzard-published range. Region pins open Quests.</p>
   <small className="ep-explore-muted">Existing Everpath artwork and region navigation positions. Island regions have separate links above; no position on this overview is assumed. On small screens, scroll the map or choose a continent for a closer view.</small>
  </div>
 </section>;
}
