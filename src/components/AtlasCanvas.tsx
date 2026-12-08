import {useTranslation} from '../lib/language';
import {useEffect,useRef,useState} from 'react';
import type {Map as LeafletMap,LayerGroup,Marker,LatLngBoundsExpression} from 'leaflet';
import {entryCategory} from '../lib/atlas-categories.mjs';
import {hasAtlasCoordinates} from '../lib/atlas-model.mjs';
import type {AtlasZone,AtlasEntry} from '../data/atlas';
import 'leaflet/dist/leaflet.css';
type Props={zone:AtlasZone;entries:AtlasEntry[];selectedId:string|null;onSelect:(id:string)=>void;reset:number};
export function AtlasCanvas({zone,entries,selectedId,onSelect,reset}:Props){
 const t=useTranslation();
 const container=useRef<HTMLDivElement>(null),map=useRef<LeafletMap|null>(null),layer=useRef<LayerGroup|null>(null);
 const dimensions=useRef({width:0,height:0});
 const markers=useRef(new Map<string,Marker>()),onSelectRef=useRef(onSelect);onSelectRef.current=onSelect;
 const [ready,setReady]=useState(false),[failure,setFailure]=useState('');
 useEffect(()=>{
  if(!container.current)return;
  let disposed=false;let observer:ResizeObserver|undefined;const image=new Image();
  setReady(false);setFailure('');
  image.onload=()=>{void import('leaflet').then(L=>{
   if(disposed||!container.current)return;
   const width=image.naturalWidth,height=image.naturalHeight;dimensions.current={width,height};
   const bounds:LatLngBoundsExpression=[[0,0],[height,width]];
   const instance=L.map(container.current,{crs:L.CRS.Simple,minZoom:-3,maxZoom:3,scrollWheelZoom:false,zoomSnap:0.1,zoomDelta:0.5,attributionControl:false});
   map.current=instance;L.imageOverlay(zone.imagePath,bounds,{alt:`${zone.name} zone map`}).addTo(instance);layer.current=L.layerGroup().addTo(instance);
   instance.fitBounds(bounds,{padding:[10,10]});instance.setMaxBounds([[-height,-width],[height*2,width*2]]);
   observer=new ResizeObserver(()=>instance.invalidateSize({pan:false}));observer.observe(container.current);
   setReady(true);
  }).catch(()=>{if(!disposed)setFailure('The interactive map could not load. The location list remains available.')})};
  image.onerror=()=>{if(!disposed)setFailure('This zone artwork is unavailable. Choose another zone or use the location list.')};image.src=zone.imagePath;
  return()=>{disposed=true;image.onload=null;image.onerror=null;observer?.disconnect();map.current?.remove();map.current=null;layer.current=null;markers.current.clear()};
 },[zone.name,zone.imagePath]);
 useEffect(()=>{
  if(!ready||!layer.current)return;
  let disposed=false;
  void import('leaflet').then(L=>{
   if(disposed||!layer.current)return;
   layer.current.clearLayers();markers.current.clear();
   for(const entry of entries){
    if(!hasAtlasCoordinates(entry,zone.name))continue;
    const category=entryCategory(entry),isQuest=entry.kind==='quest'||category.id==='quest',glyph=document.createElement('span');glyph.className=isQuest?'ep-atlas-quest-glyph':'ep-atlas-pin';if(!isQuest)glyph.style.backgroundColor=category.color;glyph.dataset.category=isQuest?'quest':category.id;glyph.setAttribute('aria-label',`${entry.name} · ${category.label}`);const glyphText=document.createElement('span');glyphText.textContent=isQuest?'!':category.glyph;glyph.appendChild(glyphText);
    const point:[number,number]=[dimensions.current.height*(1-entry.y!/100),dimensions.current.width*entry.x!/100];
    const approximate=entry.positionKind==='search-area';
    if(approximate&&!isQuest){glyph.style.borderStyle='dashed';glyph.style.opacity='0.82';glyph.style.outline='2px dashed '+category.color;glyph.style.outlineOffset='3px';}
    const evidence=approximate?t('Suggested gathering area','Önerilen toplama alanı','Empfohlenes Sammelgebiet'):entry.kind==='resource'?t('Explicit source position (not necessarily Forever-verified)','Kaynakta belirtilen konum (Forever doğrulaması kesin değil)','Explizite Quellenposition (nicht unbedingt in Forever bestätigt)'):category.label;
    const marker=L.marker(point,{title:`${entry.name} · ${evidence}`,alt:`${entry.name} · ${evidence}`,keyboard:true,icon:L.divIcon({html:glyph.outerHTML,className:isQuest?'ep-atlas-pin-wrap ep-atlas-quest-marker':'ep-atlas-pin-wrap',iconSize:isQuest?[26,30]:[31,36],iconAnchor:isQuest?[13,26]:[15,34]})});
    const label=document.createElement('div');label.className='ep-ux2-pin-tooltip';
    const add=(tag:string,value:string,className='')=>{const el=document.createElement(tag);el.textContent=value;if(className)el.className=className;label.appendChild(el)};
    const contact=entry.kind==='quest'?(entry.questContactPhase==='ends'?entry.ends:entry.starts)?.find(c=>c.name&&c.coordinates&&hasAtlasCoordinates({zone:c.zone,...c.coordinates},zone.name)&&Math.abs(c.coordinates.x-entry.x!)<.001&&Math.abs(c.coordinates.y-entry.y!)<.001):undefined;
    add('strong',entry.name);
    if(entry.kind==='quest'){
     if(entry.questId)add('span',(entry.questContactPhase==='ends'?t('Turn in: ','Teslim: ','Abgabe: '):entry.questContactPhase==='objective'?t('Objective: ','Hedef: ','Ziel: '):t('Starter: ','Başlangıç: ','Start: '))+(entry.questContactName||contact?.name||t('Not documented at this position','Bu konumda belgelenmemiş','An dieser Position nicht dokumentiert')));
     if(entry.quests?.length){add('small',t('Quests','Görevler','Quests'));for(const q of entry.quests.slice(0,4))add('span',q.name);if(entry.quests.length>4)add('small',`+${entry.quests.length-4} `+t('more','diğer','weitere'));}
    }else add('small',evidence);
    add('span',`${entry.zone} · ${entry.x!.toFixed(1)}, ${entry.y!.toFixed(1)}`,'ep-ux2-tip-location');
    add('small',t('Reference position · click for details','Referans konum · detay için tıkla','Referenzposition · Details per Klick'),'ep-ux2-tip-hint');
    marker.bindTooltip(label,{direction:'top',offset:[0,isQuest?-22:-30],className:'ep-ux2-leaflet-tooltip',opacity:1});
    marker.on('add',()=>{const el=marker.getElement();el?.addEventListener('focus',()=>marker.openTooltip());el?.addEventListener('blur',()=>marker.closeTooltip())});
    marker.on('click',()=>{marker.closeTooltip();onSelectRef.current(entry.id)});marker.addTo(layer.current);markers.current.set(entry.id,marker);if(entry.id===selectedId||entry.ownerId===selectedId)marker.getElement()?.classList.add('ep-atlas-selected-pin');
   }
  });
  return()=>{disposed=true};
 },[entries,zone.name,ready,t,selectedId]);
 useEffect(()=>{
  if(!ready||!selectedId)return;
  const entry=entries.find(e=>e.id===selectedId||e.ownerId===selectedId);if(!entry||!hasAtlasCoordinates(entry,zone.name))return;
  // Selection changes the camera; filtering alone preserves it.
  const point:[number,number]=[dimensions.current.height*(1-entry.y!/100),dimensions.current.width*entry.x!/100];
  map.current?.setView(point,Math.max(map.current.getZoom(),0),{animate:false});
  // Keep focused position visible to the left of the open drawer on wide screens.
  const drawer=document.querySelector('.ep-ux2-drawer'),mapRect=container.current?.getBoundingClientRect();if(drawer&&mapRect){const overlap=Math.max(0,mapRect.right-drawer.getBoundingClientRect().left);if(overlap>0&&overlap<mapRect.width-100)map.current?.panBy([overlap/2,0],{animate:false});}
  for(const [id,marker] of markers.current)marker.getElement()?.classList.toggle('ep-atlas-selected-pin',id===selectedId||entries.find(e=>e.id===id)?.ownerId===selectedId);
 },[selectedId,ready,entries,zone.name]);
 useEffect(()=>{map.current?.fitBounds([[0,0],[dimensions.current.height,dimensions.current.width]],{padding:[10,10]})},[reset]);
 return <><div className="ep-atlas-leaflet" ref={container} role="region" aria-label={`${zone.name} interactive map`}/>{failure?<div className="ep-atlas-error" role="alert">{failure.startsWith('The interactive')?t('The interactive map could not load. The location list remains available.','Etkileşimli harita yüklenemedi. Konum listesi kullanılabilir.','Die interaktive Karte konnte nicht geladen werden. Die Ortsliste bleibt verfügbar.'):t('This zone artwork is unavailable. Choose another zone or use the location list.','Bölge haritası mevcut değil. Başka bir bölge seç veya konum listesini kullan.','Diese Gebietskarte ist nicht verfügbar. Wähle ein anderes Gebiet oder nutze die Ortsliste.')}</div>:!ready?<div className="ep-atlas-loading" role="status">{t(`Loading ${zone.name} map…`,`${zone.name} haritası yükleniyor…`, `Karte von ${zone.name} wird geladen…`)}</div>:null}</>;
}
