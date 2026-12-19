import {categoryLabel} from '../lib/atlas-labels';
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
   const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const instance=L.map(container.current,{zoomAnimation:!reduceMotion,fadeAnimation:!reduceMotion,markerZoomAnimation:!reduceMotion,crs:L.CRS.Simple,minZoom:-3,maxZoom:3,scrollWheelZoom:false,zoomSnap:0.1,zoomDelta:0.5,attributionControl:false});
   map.current=instance;
   // Leaflet 1.9 ImageOverlay accepts an existing HTMLImageElement at runtime,
   // but @types/leaflet 1.9 declares the factory argument as string only.
   const imageOverlay=L.imageOverlay as unknown as (image:HTMLImageElement,bounds:LatLngBoundsExpression,options?:import('leaflet').ImageOverlayOptions)=>import('leaflet').ImageOverlay;
   imageOverlay(image,bounds,{alt:`${zone.name} zone map`}).addTo(instance);layer.current=L.layerGroup().addTo(instance);
   instance.fitBounds(bounds,{padding:[10,10],animate:!reduceMotion});instance.setMaxBounds([[-height,-width],[height*2,width*2]]);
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
    const category=entryCategory(entry),glyph=document.createElement('span');glyph.className='ep-atlas-pin';glyph.style.backgroundColor=category.color;glyph.dataset.category=category.id;glyph.setAttribute('aria-label',`${entry.name} · ${categoryLabel(category.id,category.label,t)}`);const glyphText=document.createElement('span');glyphText.textContent=category.glyph;glyph.appendChild(glyphText);
    const point:[number,number]=[dimensions.current.height*(1-entry.y!/100),dimensions.current.width*entry.x!/100];
    const approximate=entry.positionKind==='search-area';
    if(approximate){glyph.style.borderStyle='dashed';glyph.style.opacity='0.82';glyph.style.outline='2px dashed '+category.color;glyph.style.outlineOffset='3px';}
    const evidence=approximate?t('Suggested gathering area','Önerilen toplama alanı','Empfohlenes Sammelgebiet'):entry.kind==='resource'?t('Explicit source position (not necessarily Forever-verified)','Kaynakta belirtilen konum (Forever doğrulaması kesin değil)','Explizite Quellenposition (nicht unbedingt in Forever bestätigt)'):categoryLabel(category.id,category.label,t);
    const marker=L.marker(point,{alt:`${entry.name} · ${evidence}`,keyboard:true,icon:L.divIcon({html:glyph,className:'ep-atlas-pin-wrap',iconSize:[31,36],iconAnchor:[15,34]})});
    const label=document.createElement('span');label.textContent=`${entry.name} · ${evidence}`;marker.bindTooltip(label,{direction:'top',offset:[0,-30]});
    marker.on('tooltipopen',()=>{for(const other of markers.current.values())if(other!==marker)other.closeTooltip()});
    marker.on('click',()=>onSelectRef.current(entry.id));marker.addTo(layer.current);markers.current.set(entry.id,marker);
    const element=marker.getElement();element?.setAttribute('aria-label',`${entry.name} · ${evidence}`);element?.addEventListener('keydown',event=>{if(event.key==='Escape'&&marker.isTooltipOpen()){event.stopPropagation();marker.closeTooltip()}});
   }
  });
  return()=>{disposed=true};
 },[entries,zone.name,ready,t]);
 useEffect(()=>{
  if(!ready||!selectedId)return;
  const entry=entries.find(e=>e.id===selectedId||e.ownerId===selectedId);if(!entry||!hasAtlasCoordinates(entry,zone.name))return;
  // Selection changes the camera; filtering alone preserves it.
  const point:[number,number]=[dimensions.current.height*(1-entry.y!/100),dimensions.current.width*entry.x!/100];
  map.current?.setView(point,Math.max(map.current.getZoom(),0),{animate:false});
  for(const [id,marker] of markers.current)marker.getElement()?.classList.toggle('ep-atlas-selected-pin',id===selectedId||entries.find(e=>e.id===id)?.ownerId===selectedId);
 },[selectedId,ready,entries,zone.name]);
 useEffect(()=>{map.current?.fitBounds([[0,0],[dimensions.current.height,dimensions.current.width]],{padding:[10,10],animate:!window.matchMedia('(prefers-reduced-motion: reduce)').matches})},[reset]);
 return <><div className="ep-atlas-leaflet" ref={container} role="region" aria-label={t(`${zone.name} interactive map`,`${zone.name} etkileşimli haritası`,`Interaktive Karte: ${zone.name}`)}/>{failure?<div className="ep-atlas-error" role="alert">{failure.startsWith('The interactive')?t('The interactive map could not load. The location list remains available.','Etkileşimli harita yüklenemedi. Konum listesi kullanılabilir.','Die interaktive Karte konnte nicht geladen werden. Die Ortsliste bleibt verfügbar.'):t('This zone artwork is unavailable. Choose another zone or use the location list.','Bölge haritası mevcut değil. Başka bir bölge seç veya konum listesini kullan.','Diese Gebietskarte ist nicht verfügbar. Wähle ein anderes Gebiet oder nutze die Ortsliste.')}</div>:!ready?<div className="ep-atlas-loading" role="status">{t(`Loading ${zone.name} map…`,`${zone.name} haritası yükleniyor…`, `Karte von ${zone.name} wird geladen…`)}</div>:null}</>;
}
