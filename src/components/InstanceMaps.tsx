import {useState} from 'react';
export type MapEntrance={zone:string;x:number;y:number;scope?:string;mapPath?:string};
export type InteriorFloor={path:string;scope?:string;title?:string;bosses?:{name:string;x:number;y:number}[]};
export type InstanceMapRecord={name:string;kind?:string;entrances?:MapEntrance[];locationNote?:string[];interiorMap?:string;interiorMaps?:InteriorFloor[]};
type Locale='tr'|'en'|'de';
const safePath=(path:unknown):path is string=>typeof path==='string'&&/^\/maps\/[a-z0-9-]+\.(webp|png|jpg)$/.test(path);
const validPoint=(p:{x:number;y:number})=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100&&!(p.x===0&&p.y===0);
export function InstanceMaps({record,locale,assetBase='',section='both'}:{record:InstanceMapRecord;locale:Locale;assetBase?:string;section?:'both'|'entrance'|'interior'}){
 const t=(en:string,tr:string,de:string)=>locale==='tr'?tr:locale==='de'?de:en;
 const entrances=(record.entrances??[]).filter(e=>e.zone&&validPoint(e));
 const floors=(record.interiorMaps?.length?record.interiorMaps:record.interiorMap?[{path:record.interiorMap,scope:'layout'}]:[]).filter(f=>safePath(f.path)) as InteriorFloor[];
 const [entryIndex,setEntryIndex]=useState(0),[floorIndex,setFloorIndex]=useState(0),[unavailable,setUnavailable]=useState<string[]>([]);
 const failed=(path:string)=>setUnavailable(old=>old.includes(path)?old:[...old,path]);
 const entrance=entrances[entryIndex]??entrances[0],floor=floors[floorIndex]??floors[0];
 const note=record.locationNote?.[locale==='tr'?0:locale==='en'?1:2];
 return <div className="instance-map-grid">
 {section!=='interior'&&entrance&&<section className="instance-map-panel"><h3>{record.kind==='raid'?t('Raid location','Baskın konumu','Schlachtzugstandort'):t('Dungeon location','Zindan konumu','Dungeonstandort')}</h3>
 {entrances.length>1&&<div className="instance-map-tabs" role="group" aria-label={t('Entrances','Girişler','Eingänge')}>{entrances.map((e,i)=><button key={i} type="button" aria-pressed={entryIndex===i} onClick={()=>setEntryIndex(i)}>{e.zone} · {e.x}, {e.y}</button>)}</div>}
 <p className="instance-map-coordinate"><strong>{entrance.zone}</strong><span>{entrance.x}, {entrance.y}{entrance.scope==='shared-approach'?' · '+t('Shared approach','Ortak giriş yolu','Gemeinsamer Zugang'):entrance.scope==='approximate'?' · '+t('Approximate','Yaklaşık','Ungefähr'):''}</span></p>
 {safePath(entrance.mapPath)&&!unavailable.includes(entrance.mapPath)&&<figure className="instance-map-figure"><img src={assetBase+entrance.mapPath} alt={entrance.zone} onError={()=>failed(entrance.mapPath!)} loading="lazy" decoding="async"/><span className="instance-map-pin" style={{left:entrance.x+'%',top:entrance.y+'%'}} role="img" aria-label={record.name+' · '+entrance.x+', '+entrance.y} title={record.name}>●</span></figure>}
 {unavailable.includes(entrance.mapPath??'')&&<p>{t('Map image unavailable. Coordinates remain available.','Harita görseli yüklenemedi; koordinatlar kullanılabilir.','Kartenbild nicht verfügbar. Die Koordinaten bleiben verfügbar.')}</p>}{note&&<p>{note}</p>}</section>}
 {section!=='entrance'&&<section className="instance-map-panel"><h3>{record.kind==='raid'?t('Raid interior map','Baskın iç haritası','Schlachtzug-Innenkarte'):t('Dungeon interior map','Zindan iç haritası','Dungeon-Innenkarte')}</h3>
 {floor&&!unavailable.includes(floor.path)?<>{floors.length>1&&<div className="instance-map-tabs" role="group" aria-label={t('Floors','Katlar','Ebenen')}>{floors.map((f,i)=><button key={i} type="button" aria-pressed={floorIndex===i} onClick={()=>setFloorIndex(i)}>{f.title??t('Part','Bölüm','Teil')+' '+(i+1)}</button>)}</div>}
 <figure className="instance-map-figure"><img src={assetBase+floor.path} alt={record.name+' · '+t('layout','yerleşim','Grundriss')} onError={()=>failed(floor.path)} loading="lazy" decoding="async"/>{(floor.bosses??[]).filter(validPoint).map((b,i)=><span key={i} className="instance-map-boss" style={{left:b.x+'%',top:b.y+'%'}} title={b.name} aria-label={b.name}>{i+1}</span>)}</figure>
 {!!floor.bosses?.length&&<ol className="instance-map-legend">{floor.bosses.filter(validPoint).map((b,i)=><li key={i}>{b.name}</li>)}</ol>}
 {floor.scope==='layout'&&<p className="instance-map-caption">{t('Area layout; boss positions have not been verified.','Alan yerleşimi; boss konumları henüz doğrulanmadı.','Gebietsübersicht; Bosspositionen noch nicht bestätigt.')}</p>}</>:<p className="instance-map-caption">{t('No verified interior map yet.','Doğrulanmış iç harita henüz yok.','Noch keine bestätigte Innenkarte.')}</p>}</section>}
 </div>;
}
