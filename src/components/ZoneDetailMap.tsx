import {useEffect,useRef,useState} from 'react';
import {useDialogFocus} from '../lib/dialog-focus';
import {createPortal} from 'react-dom';
import {getZoneArtwork,zoneArtworkUrl} from '../data/zone-map-registry';
import '../zone-detail-map.css';
import {KalimdorNpcOverlay} from './KalimdorNpcOverlay'; // everpath-v2.3.2
import '../zone-detail-v226.css';

type Resource={name:string;skill:number|null;source?:string};
type Props={name:string;profession:string;skill:number;levelText?:string;territory?:string;resources:Resource[];loading?:boolean;error?:string;onProfessionChange:(value:'herbalism'|'mining'|'skinning'|'fishing')=>void;onSkillChange:(value:number)=>void;onClose:()=>void};
type Npc={kind:string;id:number|null;name:string;source:string;seenInForever:boolean;zone?:string;coordinates?:{x:number;y:number}|null;specialty?:string|null;inventorySummary?:string|null};
type NpcResult={records:Npc[];partial:boolean;note:string};
const clamp=(v:number)=>Math.max(1,Math.min(4,v));
export function ZoneDetailMap({name,profession,skill,levelText,territory,resources,loading,error,onProfessionChange,onSkillChange,onClose}:Props){
 const dialog=useRef<HTMLElement>(null);useDialogFocus(dialog,true,onClose);
 const zone=getZoneArtwork(name);
 const [failed,setFailed]=useState(false);
 const [scale,setScale]=useState(1);
 const [offset,setOffset]=useState({x:0,y:0});
 const [npcs,setNpcs]=useState<NpcResult|null>(null);
 const [npcBusy,setNpcBusy]=useState(false);
 const [focusNpc,setFocusNpc]=useState<{npc:Npc;sequence:number}|null>(null); // everpath-v2.3.3
 const [npcError,setNpcError]=useState('');
 const [showNpc,setShowNpc]=useState(false);
 const [npcQuery,setNpcQuery]=useState('');
 const [infoPos,setInfoPos]=useState<{left:number;top:number}|null>(null);
 const showInfo=(el:HTMLElement)=>{const r=el.getBoundingClientRect();setInfoPos({left:Math.min(window.innerWidth-12,Math.max(12,r.right)),top:Math.max(12,r.top-12)})};
 const [npcFilter,setNpcFilter]=useState<'all'|'vendor'|'quest'>('all');
 const visibleNpcs=(npcs?.records||[]).filter(n=>(npcFilter==='all'||(npcFilter==='vendor'?n.kind.toLowerCase().includes('vendor'):n.kind.toLowerCase().includes('quest')))&&(!npcQuery.trim()||n.name.toLowerCase().includes(npcQuery.trim().toLowerCase())||(n.specialty||'').toLowerCase().includes(npcQuery.trim().toLowerCase())));
 useEffect(()=>{let active=true;setNpcBusy(true);setNpcError('');setNpcs(null);setShowNpc(false);fetch('/__everpath/zone-npcs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({zone:name})}).then(async r=>{const v=await r.json();if(!r.ok)throw Error(v.error||'NPC lookup unavailable');if(active)setNpcs(v)}).catch(e=>{if(active)setNpcError(e instanceof Error?e.message:'NPC lookup failed')}).finally(()=>{if(active)setNpcBusy(false)});return()=>{active=false}},[name]);
 const drag=useRef<{x:number;y:number;ox:number;oy:number}|null>(null);
 const closeRef=useRef(onClose);closeRef.current=onClose;
 useEffect(()=>{setFailed(false);setScale(1);setOffset({x:0,y:0});setFocusNpc(null);},[name]);


 if(!zone)return null;
 const zoom=(step:number)=>setScale(v=>clamp(Math.round((v+step)*100)/100));
 return <div className="ep-zdm-backdrop" onMouseDown={e=>{if(e.currentTarget===e.target)onClose()}}>
  <section ref={dialog} className="ep-zdm" role="dialog" aria-modal="true" aria-label={`${name} detailed zone map`}>
   <header className="ep-zdm__header"><div><small>EVERPATH · KALIMDOR ZONE MAP</small><h2>{name}</h2><p>{territory||'Territory not verified'} · Character levels: {levelText||'Unknown'}</p></div><div className="ep-zdm__actions"><button onClick={()=>zoom(.25)} type="button">+ Zoom</button><button onClick={()=>zoom(-.25)} type="button">− Zoom</button><button onClick={()=>{setScale(1);setOffset({x:0,y:0})}} type="button">Reset</button><button className="ep-zdm__close" onClick={onClose} type="button">← Back to Azeroth</button></div></header>
   <div className="ep-zdm__body">
    <div className="ep-zdm__viewport" onWheel={e=>{e.stopPropagation();zoom(e.deltaY<0?.15:-.15)}} onPointerDown={e=>{if(e.button!==0)return;drag.current={x:e.clientX,y:e.clientY,ox:offset.x,oy:offset.y};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(!drag.current)return;const r=e.currentTarget.getBoundingClientRect();setOffset({x:drag.current.ox+(e.clientX-drag.current.x)/r.width*100,y:drag.current.oy+(e.clientY-drag.current.y)/r.height*100})}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>
     {!failed?<KalimdorNpcOverlay name={name} file={zone.file} src={zoneArtworkUrl(zone)} scale={scale} offset={offset} records={npcs?.records??[]} loading={npcBusy} error={npcError} onImageError={()=>setFailed(true)} focusRequest={focusNpc} onCameraChange={camera=>{setScale(camera.scale);setOffset(camera.offset)}}/>:<div className="ep-zdm__empty"><strong>Detailed map image unavailable</strong><p>Expected local image: <code>public/maps/{zone.file}</code></p><p>The application will not substitute another zone map.</p></div>}
    </div>
    <aside className="ep-zdm__info" aria-label="Zone details and NPC directory">
     <div className="ep-zdm__info-title"><strong>Zone information</strong><span>{territory||'Unknown faction'}</span></div>
     <div className="ep-zdm__fact"><small>Character level guidance</small><b>{levelText||'Unknown'}</b></div>
     <section className="ep-zdm__controls" aria-label="Gathering settings">
      <label>Gathering profession<select aria-label="Gathering profession" value={profession} onChange={e=>onProfessionChange(e.target.value as 'herbalism'|'mining'|'skinning'|'fishing')}><option value="herbalism">Herbalism</option><option value="mining">Mining</option><option value="skinning">Skinning</option><option value="fishing">Fishing</option></select></label>
      <label>Your {profession} skill <strong>{skill}</strong><input aria-label="Gathering skill" type="range" min="1" max="300" value={skill} onChange={e=>onSkillChange(Number(e.target.value))}/></label>
      <label>Exact skill<input aria-label="Exact gathering skill" type="number" min="1" max="300" value={skill} onChange={e=>onSkillChange(Math.max(1,Math.min(300,Number(e.target.value)||1)))}/></label>
     </section>
     <h3>Gathering resources <span className="ep-zdm__count">{resources.length}</span></h3>
     {loading?<p role="status">Loading ForeverDB zone data…</p>:error?<p role="alert">{/FOREVERDB_API_KEY/.test(error)?'Live gathering needs your local ForeverDB key.':error}</p>:resources.length?<div className="ep-zdm__items">{resources.map((r,i)=><div key={`${r.name}-${i}`}><span>{r.name}</span><small>{r.skill===null?'Skill unknown':r.skill<=skill?`✓ Skill ${r.skill}`:`Requires ${r.skill}`}</small></div>)}</div>:<p>No verified resources for this zone and profession in the current API result.</p>}
     <section className="ep-zdm__npcs" aria-label="NPC directory">
      <div className="ep-zdm__npcs-heading"><h3>NPCs & vendors</h3><button type="button" onClick={()=>setShowNpc(v=>!v)} aria-expanded={showNpc} aria-controls="ep-zdm-npc-list">{showNpc?'Hide':'Browse'} {npcs?.records?.length??''}</button></div>
      {npcBusy?<p role="status">Loading NPCs from ForeverDB…</p>:npcError?<p role="alert">{/FOREVERDB_API_KEY/.test(npcError)?'Live NPC lookup needs your local ForeverDB key. Open the Living Atlas to browse saved quest NPCs.':`NPC data unavailable: ${npcError}`}</p>:npcs?<>
       {npcs.partial&&<p className="ep-zdm__muted">Some ForeverDB categories could not be loaded.</p>}
       {showNpc&&<div id="ep-zdm-npc-list">
        <div className="ep-zdm__npc-filters"><input type="search" aria-label="Search NPCs" placeholder="Search name or vendor type" value={npcQuery} onChange={e=>setNpcQuery(e.target.value)}/><select aria-label="Filter NPC type" value={npcFilter} onChange={e=>setNpcFilter(e.target.value as 'all'|'vendor'|'quest')}><option value="all">All types</option><option value="vendor">Vendors</option><option value="quest">Quest NPCs</option></select></div>
        <p className="ep-zdm__muted">{visibleNpcs.length} of {npcs.records.length} matching records</p>
        {visibleNpcs.length?<div className="ep-zdm__npc-list">{visibleNpcs.map((v,i)=><article className="ep-zdm__npc-card" key={`${v.kind}-${v.id??v.name}-${i}`}><div className="ep-zdm__npc-top"><strong>{v.name}</strong><span className="ep-zdm__npc-type">{v.kind.toLowerCase().includes('vendor')?'Vendor':v.kind.toLowerCase().includes('quest')?'Quest NPC':'NPC'}</span></div><p>{v.specialty?`Vendor type: ${v.specialty}`:v.kind.toLowerCase().includes('vendor')?'Vendor specialty not provided by the API.':'Quest-related NPC; no vendor specialty reported.'}</p>{v.inventorySummary&&<p>{v.inventorySummary}</p>}<small>{v.seenInForever?'Recorded for Forever':v.source||'Data source not confirmed'}</small><button type="button" className="ep-npc-locate-action" disabled={!v.coordinates||!Number.isFinite(v.coordinates.x)||!Number.isFinite(v.coordinates.y)||v.coordinates.x<0||v.coordinates.y<0||v.coordinates.x>100||v.coordinates.y>100||(v.zone !== undefined && v.zone.toLowerCase().replace(/[^a-z0-9]/g,'')!==name.toLowerCase().replace(/[^a-z0-9]/g,''))} onClick={()=>setFocusNpc(prev=>({npc:v,sequence:(prev?.sequence??0)+1}))} title={!v.coordinates?"No zone coordinates available":"Preview on the zone map (unverified)"} aria-label={`Locate ${v.name} on ${name} (candidate position)`}>◎ Locate on map</button></article>)}</div>:<p className="ep-zdm__muted">No matching NPCs for this filter.</p>}
       </div>}
      </>:null}
     </section>
     <a className="ep-atlas-open-link" href={`#/atlas?zone=${encodeURIComponent(name)}`}>Open zone quests & field notes ↗</a><div className="ep-zdm__source"><a href="https://foreverdb.net" target="_blank" rel="noreferrer">Data from ForeverDB.net ↗</a><button className="ep-zdm__info-trigger" type="button" aria-label="About NPC coverage and map accuracy" aria-describedby={infoPos?'ep-zdm-accuracy-tooltip':undefined} onMouseEnter={e=>showInfo(e.currentTarget)} onMouseLeave={()=>setInfoPos(null)} onFocus={e=>showInfo(e.currentTarget)} onBlur={()=>setInfoPos(null)}>ⓘ</button></div>
     {infoPos&&createPortal(<div id="ep-zdm-accuracy-tooltip" role="tooltip" className="ep-zdm__floating-tooltip" style={{left:infoPos.left,top:infoPos.top}}><strong>Data coverage & map accuracy</strong><p>NPC listings are partial: supported ForeverDB vendor and quest records only. Exact NPC pins need verified positions and image calibration.</p><p>Character level guidance is not gathering skill. Herb and ore spawn positions are not verified.</p></div>,document.body)}
    </aside>
   </div>
   <footer className="ep-zdm__footer">Local region artwork · Drag to pan · Scroll to zoom · Esc to close. Warcraft artwork © Blizzard Entertainment.</footer>
  </section>
 </div>
}
