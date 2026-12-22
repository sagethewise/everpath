import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Maximize2,X} from 'lucide-react';
import {interiorMap,isDrawnMap,sharedInteriorMap} from '../data/interior-maps';
import {dungeonSlug} from '../lib/dungeon-path.mjs';
export type MapEntrance={zone:string;x:number;y:number;scope?:string;mapPath?:string};
export type InteriorFloor={path:string;scope?:string;title?:string;bosses?:{name:string;x:number;y:number}[]};
export type InstanceMapRecord={name:string;slug?:string|null;wingSlug?:string|null;kind?:string;entrances?:MapEntrance[];locationNote?:string[];interiorMap?:string;interiorMaps?:InteriorFloor[]};
type Locale='tr'|'en'|'de';
const safePath=(path:unknown):path is string=>typeof path==='string'&&/^\/maps\/[a-z0-9-]+\.(webp|png|jpg)$/.test(path);
const validPoint=(p:{x:number;y:number})=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100&&!(p.x===0&&p.y===0);
// Keep achievement equivalence separate from physical entrance restrictions.
export function FactionAchievementNote({record,locale}:{record:InstanceMapRecord;locale:Locale}){
 const slug=record.name.toLowerCase().replace(/^the /,'').replace(/[^a-z0-9]+/g,'-');
 if(slug!=='hall-of-thanes'&&slug!=='ragefire-chasm')return null;
 const alliance=slug==='hall-of-thanes';
 const text=locale==='tr'?'Novice Spelunker için Hall of Thanes veya Ragefire Chasm yeterlidir; ikisini de tamamlamak gerekmez.':locale==='de'?'Für Novice Spelunker genügt Hall of Thanes oder Ragefire Chasm; beide sind nicht erforderlich.':'For Novice Spelunker, either Hall of Thanes or Ragefire Chasm counts. You do not need to complete both.';
 const label=alliance?'Alliance · Hall of Thanes':'Horde · Ragefire Chasm';
 return <aside className="instance-achievement-note"><strong>{label}</strong><p>{text}</p></aside>;
}
export function MapPreview({src,alt,children,onError,locale,detailed=false}:{detailed?:boolean;src:string;alt:string;children?:ReactNode;onError?:()=>void;locale:Locale}){
 const [expanded,setExpanded]=useState(false),dialog=useRef<HTMLDialogElement>(null);
 const openLabel=locale==='tr'?'Haritayı büyüt':locale==='de'?'Karte vergrößern':'Enlarge map';
 const closeLabel=locale==='tr'?'Kapat':locale==='de'?'Schließen':'Close';
 useEffect(()=>{if(!expanded)return;const node=dialog.current;if(node&&!node.open)node.showModal();return()=>{if(node?.open)node.close()}},[expanded]);
 const map=(large=false)=><figure className="instance-map-figure"><img src={src} alt={alt} onError={onError} loading={large?'eager':'lazy'} decoding="async"/>{children}</figure>;
 return <><button type="button" className={'instance-map-preview'+(detailed?' instance-map-preview--detailed':'')} onClick={()=>setExpanded(true)} aria-label={openLabel+' · '+alt}>{map()}<span className="instance-map-expand"><Maximize2 size={15}/>{openLabel}</span></button>
 {expanded&&<dialog ref={dialog} className={'instance-map-lightbox'+(detailed?' instance-map-lightbox--detailed':'')} aria-label={alt} onCancel={e=>{e.preventDefault();setExpanded(false)}} onClick={e=>{if(e.target===e.currentTarget)setExpanded(false)}}><header><strong>{alt}</strong><button type="button" onClick={()=>setExpanded(false)} aria-label={closeLabel}><X size={22}/></button></header><div className="instance-map-large">{map(true)}</div></dialog>}</>;
}
export function InstanceMaps({record,locale,assetBase='',section='both'}:{record:InstanceMapRecord;locale:Locale;assetBase?:string;section?:'both'|'entrance'|'interior'}){
 const t=(en:string,tr:string,de:string)=>locale==='tr'?tr:locale==='de'?de:en;
 const entrances=(record.entrances??[]).filter(e=>e.zone&&validPoint(e));
 const pageSlug=[record.wingSlug,record.slug,dungeonSlug(record.name)].find(v=>interiorMap(v))??null,stored=interiorMap(pageSlug);
 const ownFloors=(record.interiorMaps?.length?record.interiorMaps:record.interiorMap?[{path:record.interiorMap,scope:'layout'}]:[]).filter(f=>safePath(f.path)) as InteriorFloor[];
 const [entryIndex,setEntryIndex]=useState(0),[floorIndex,setFloorIndex]=useState(0),[unavailable,setUnavailable]=useState<string[]>([]);
 const failed=(path:string)=>setUnavailable(old=>old.includes(path)?old:[...old,path]);
 const entrance=entrances[entryIndex]??entrances[0],labelled=Boolean(stored&&!unavailable.includes(stored)),floors:InteriorFloor[]=labelled?[{path:stored!}]:ownFloors,floor=floors[floorIndex]??floors[0];
 const note=record.locationNote?.[locale==='tr'?0:locale==='en'?1:2];
 return <><FactionAchievementNote record={record} locale={locale}/><div className="instance-map-grid">
 {section!=='interior'&&entrance&&<section className="instance-map-panel"><h3>{record.kind==='raid'?t('Raid location','Baskın konumu','Schlachtzugstandort'):t('Dungeon location','Zindan konumu','Dungeonstandort')}</h3>
 {entrances.length>1&&<div className="instance-map-tabs" role="group" aria-label={t('Entrances','Girişler','Eingänge')}>{entrances.map((e,i)=><button key={i} type="button" aria-pressed={entryIndex===i} onClick={()=>setEntryIndex(i)}>{e.zone} · {e.x}, {e.y}</button>)}</div>}
 <p className="instance-map-coordinate"><strong>{entrance.zone}</strong><span>{entrance.x}, {entrance.y}{entrance.scope==='shared-approach'?' · '+t('Shared approach','Ortak giriş yolu','Gemeinsamer Zugang'):entrance.scope==='approximate'?' · '+t('Approximate','Yaklaşık','Ungefähr'):''}</span></p>
 {safePath(entrance.mapPath)&&!unavailable.includes(entrance.mapPath)&&<MapPreview src={assetBase+entrance.mapPath} alt={entrance.zone} onError={()=>failed(entrance.mapPath!)} locale={locale}><span className="instance-map-pin" style={{left:entrance.x+'%',top:entrance.y+'%'}} role="img" aria-label={record.name+' · '+entrance.x+', '+entrance.y} title={record.name}>●</span></MapPreview>}
 {unavailable.includes(entrance.mapPath??'')&&<p>{t('Map image unavailable. Coordinates remain available.','Harita görseli yüklenemedi; koordinatlar kullanılabilir.','Kartenbild nicht verfügbar. Die Koordinaten bleiben verfügbar.')}</p>}{note&&<p>{note}</p>}</section>}
 {section!=='entrance'&&floor&&!unavailable.includes(floor.path)&&<section className={'instance-map-panel'+(labelled?' instance-map-panel--detailed':'')}><h3>{record.kind==='raid'?t('Raid interior map','Baskın iç haritası','Schlachtzug-Innenkarte'):t('Dungeon interior map','Zindan iç haritası','Dungeon-Innenkarte')}</h3>
 {floors.length>1&&<div className="instance-map-tabs" role="group" aria-label={t('Floors','Katlar','Ebenen')}>{floors.map((f,i)=><button key={i} type="button" aria-pressed={floorIndex===i} onClick={()=>setFloorIndex(i)}>{f.title??t('Part','Bölüm','Teil')+' '+(i+1)}</button>)}</div>}
 <MapPreview detailed={labelled} src={labelled?floor.path:assetBase+floor.path} alt={record.name+' · '+t('interior map','iç harita','Innenkarte')} onError={()=>failed(floor.path)} locale={locale}>{(floor.bosses??[]).filter(validPoint).map((b,i)=><span key={i} className="instance-map-boss" style={{left:b.x+'%',top:b.y+'%'}} title={b.name} aria-label={b.name}>{i+1}</span>)}</MapPreview>
 {!!floor.bosses?.length&&<ol className="instance-map-legend">{floor.bosses.filter(validPoint).map((b,i)=><li key={i}>{b.name}</li>)}</ol>}
 {labelled&&isDrawnMap(pageSlug)&&<p className="instance-map-caption">{t('Our own drawing of the route; rooms and distances are not to scale.','Yolu gösteren kendi çizimimiz; odalar ve mesafeler ölçekli değildir.','Unsere eigene Zeichnung des Weges; Räume und Entfernungen sind nicht maßstabsgetreu.')}</p>}
 {labelled&&sharedInteriorMap(pageSlug)&&<p className="instance-map-caption">{t('One map shows all three wings of Maraudon.','Bu harita Maraudon’un üç kanadını birlikte gösterir.','Diese Karte zeigt alle drei Flügel von Maraudon.')}</p>}
 {floor.scope==='layout'&&<p className="instance-map-caption">{t('Area layout; boss positions have not been verified.','Alan yerleşimi; boss konumları henüz doğrulanmadı.','Gebietsübersicht; Bosspositionen noch nicht bestätigt.')}</p>}</section>}
 </div></>;
}
