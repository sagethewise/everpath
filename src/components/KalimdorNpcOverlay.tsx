import {useEffect,useMemo,useRef,useState} from 'react';
import '../kalimdor-npc-preview.css';
import '../kalimdor-npc-locate.css';
import '../kalimdor-npc-focus-ux.css';

export type KalimdorNpc={kind:string;id:number|null;name:string;zone?:string;coordinates?:{x:number;y:number}|null;seenInForever?:boolean;specialty?:string|null;source?:string};
export type NpcFocusRequest={npc:KalimdorNpc;sequence:number}|null;
type Props={name:string;file:string;src:string;scale:number;offset:{x:number;y:number};records:KalimdorNpc[];loading:boolean;error:string;onImageError:()=>void;focusRequest?:NpcFocusRequest;onCameraChange?:(camera:{scale:number;offset:{x:number;y:number}})=>void};
const kalimdor=new Set(['teldrassil','ashenvale','thebarrens','durotar','azshara','darkshore','desolace','dustwallowmarsh','felwood','feralas','moonglade','mulgore','silithus','stonetalonmountains','tanaris','thousandneedles','ungorocrater','winterspring','mounthyjal','shendralas','darnassus','orgrimmar','thunderbluff']);
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
export function isNpcLocatable(n:KalimdorNpc,zone:string){const c=n.coordinates;return !!c&&Number.isFinite(c.x)&&Number.isFinite(c.y)&&c.x>=0&&c.x<=100&&c.y>=0&&c.y<=100&&(!n.zone||normalize(n.zone)===normalize(zone));}
const markerKey=(n:KalimdorNpc)=>`${n.kind}:${n.id??n.name}`;
/** Coordinates remain candidates until zone image projection + Classic-vs-Forever data is verified. */
export function KalimdorNpcOverlay({name,file,src,scale,offset,records,loading,error,onImageError,focusRequest,onCameraChange}:Props){
 const [enabled,setEnabled]=useState(false);
 const [showAll,setShowAll]=useState(false);
 const [filter,setFilter]=useState<'all'|'vendor'|'quest'>('all');
 const [imageSize,setImageSize]=useState({w:0,h:0});
 const [stageSize,setStageSize]=useState({w:0,h:0});
 const [active,setActive]=useState<string|null>(null);
 const stage=useRef<HTMLDivElement>(null);
 const supported=kalimdor.has(normalize(name));
 useEffect(()=>{setEnabled(false);setShowAll(false);setActive(null);setImageSize({w:0,h:0});},[name]);
 useEffect(()=>{const el=stage.current;if(!el)return;const update=()=>setStageSize({w:el.clientWidth,h:el.clientHeight});update();if(typeof ResizeObserver==='undefined')return;const ob=new ResizeObserver(update);ob.observe(el);return()=>ob.disconnect();},[name]);
 const candidates=useMemo(()=>records.filter(n=>isNpcLocatable(n,name)),[records,name]);
 const visible=candidates.filter(n=>filter==='all'||(filter==='vendor'?n.kind.toLowerCase().includes('vendor'):n.kind.toLowerCase().includes('quest'))).slice(0,100);
 const displayed=showAll?visible:candidates.filter(n=>markerKey(n)===active);
 const ratio=imageSize.w>0&&imageSize.h>0?imageSize.w/imageSize.h:0;
 const rw=ratio?Math.min(stageSize.w,stageSize.h*ratio):0;
 const rh=ratio?rw/ratio:0;
 const locate=(n:KalimdorNpc)=>{
  if(!supported||!isNpcLocatable(n,name)||rw<=0||rh<=0||!stageSize.w||!stageSize.h)return;
  const xy=n.coordinates!;
  const imageX=(stageSize.w-rw)/2+rw*xy.x/100;
  const imageY=(stageSize.h-rh)/2+rh*xy.y/100;
  const nextScale=2;
  const nextOffset={x:((stageSize.w/2-imageX)*nextScale/stageSize.w)*100,y:((stageSize.h/2-imageY)*nextScale/stageSize.h)*100};
  setEnabled(true);setShowAll(false);setActive(markerKey(n));onCameraChange?.({scale:nextScale,offset:nextOffset});
 };
 useEffect(()=>{if(!focusRequest||!supported||!rw||!rh)return;locate(focusRequest.npc);/* one focus command per sequence */},[focusRequest?.sequence,rw,rh,name]);
 return <div ref={stage} className="ep-kal-stage" style={{transform:`translate(${offset.x}%,${offset.y}%) scale(${scale})`}}>
  <img key={file} src={src} draggable={false} alt={`${name} in-game zone map`} onLoad={e=>setImageSize({w:e.currentTarget.naturalWidth,h:e.currentTarget.naturalHeight})} onError={onImageError}/>
  {supported&&enabled&&rw>0&&rh>0&&<div className="ep-kal-overlay" style={{width:rw,height:rh,left:(stageSize.w-rw)/2,top:(stageSize.h-rh)/2}}>
   {displayed.map((n,i)=>{const k=markerKey(n);return <button key={`${k}-${i}`} type="button" className={`ep-kal-marker ${n.kind.toLowerCase().includes('vendor')?'is-vendor':'is-quest'} ${active===k?'ep-kal-marker--active':''}`} style={{left:`${n.coordinates!.x}%`,top:`${n.coordinates!.y}%`}} aria-label={`${n.name}: candidate NPC position`} title={`${n.name} · Candidate position (not calibrated)`} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();setActive(k)}}><span className="ep-kal-dot"/>{active===k&&<span className="ep-kal-marker-label"><strong>{n.name}</strong>{n.specialty&&<small>{n.specialty}</small>}<small>{n.kind} · Candidate position</small><small>{n.seenInForever?'Seen in Forever':'Classic/reference source: not confirmed in Forever'}</small></span>}</button>})}
  </div>}
  {supported&&<div className="ep-kal-controls" onPointerDown={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()}>
   <label><input type="checkbox" checked={showAll} onChange={e=>{setShowAll(e.target.checked);setEnabled(e.target.checked||!!active)}}/> Show all candidate pins <b>(unverified)</b></label>
   {enabled&&<><select aria-label="NPC marker type" value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option value="all">All NPC types</option><option value="vendor">Vendors</option><option value="quest">Quest NPCs</option></select><small>{loading?'Loading…':error?'NPC data unavailable':`${displayed.length} visible · ${candidates.length} locatable candidates · ${records.length} NPC records`}</small><small>Candidate coordinates are not verified for travel. Locate shows only your selected NPC; use the checkbox to display all candidates.</small></>}
  </div>}
 </div>;
}
