import {useMemo,useState,type CSSProperties} from 'react';
import {Compass,Search,MapPin,ArrowRight} from 'lucide-react';
import navigation from '../data/world-navigation.json';
import {getZoneLevel,isCapitalCity,zoneLevelLabel,zoneLevelNote} from '../data/zone-levels';
import type {AtlasZone} from '../data/atlas';
import {useTranslation} from '../lib/language';
import {continentLabel} from '../lib/atlas-labels';
import './world-atlas.css';
import {WORLD_CROPS as crops,worldPinPosition} from '../lib/world-navigation.mjs';

type Props={scope:string;zones:AtlasZone[];onScope:(v:string)=>void;onExplore:(v:string)=>void};

export function WorldAtlas({scope,zones,onScope,onExplore}:Props){
 const t=useTranslation();
 const [query,setQuery]=useState(''),[ready,setReady]=useState(false),[failed,setFailed]=useState(false);
 const crop=crops[scope]??crops.Azeroth;
 const shown=useMemo(()=>zones.filter(z=>(scope==='Azeroth'||z.continent===scope)&&z.name.toLowerCase().includes(query.trim().toLowerCase())),[zones,scope,query]);
 const shownNames=new Set(shown.map(z=>z.name));
 const pins=navigation.pins.filter(p=>shownNames.has(p.name));
 const islands=zones.filter(z=>z.continent==='Other regions'&&z.name.toLowerCase().includes(query.trim().toLowerCase()));
 const aspect=navigation.width*crop.width/(navigation.height*crop.height);
 return <section className="ep-world-atlas" aria-label={t('Azeroth region navigator','Azeroth bölge gezgini','Azeroth-Gebietsnavigator')}>
  <aside className="ep-atlas-sidebar ep-world-sidebar">
   <div className="ep-explore-sidebar-title"><h2>{t('Choose your next chapter','Sıradaki durağını seç','Wähle dein nächstes Ziel')}</h2><Compass size={19}/></div>
   <label className="ep-atlas-field">{t('Zone','Bölge','Gebiet')}<select aria-label={t('Atlas zone','Atlas bölgesi','Atlas-Gebiet')} value={scope} onChange={e=>{const v=e.target.value;if(crops[v])onScope(v);else onExplore(v)}}>
    <optgroup label={continentLabel('World & continents',t)}>{Object.keys(crops).map(name=><option key={name}>{name}</option>)}</optgroup>
    {['Kalimdor','Eastern Kingdoms','Other regions'].map(c=><optgroup key={c} label={continentLabel(c,t)}>{zones.filter(z=>z.continent===c).map(z=><option key={z.name}>{z.name}</option>)}</optgroup>)}
   </select></label>
   <label className="ep-atlas-search"><Search size={16}/><input aria-label={t('Search regions','Bölge ara','Gebiete suchen')} placeholder={t('Find a region…','Bölge bul…','Gebiet finden…')} value={query} onChange={e=>setQuery(e.target.value)}/></label>
   <p className="ep-explore-muted">{t('Find a level range at a glance. Select a region to open its quests, services and gathering.','Seviyene uygun bölgeyi bul. Bölgeyi seçince görevleri, hizmetleri ve toplama noktaları açılır.','Finde ein Gebiet für deine Stufe. Ein Klick öffnet Quests, Dienste und Sammelorte.')}</p>
   <div className="ep-world-zone-list" role="region" aria-label={t('Region results','Bölge sonuçları','Gefundene Gebiete')} tabIndex={0}>{shown.map(z=><button key={z.name} onClick={()=>onExplore(z.name)}>
    <MapPin size={14}/><span><strong>{z.name}</strong><small>{continentLabel(z.continent,t)}</small></span><em>{zoneLevelLabel(z.name,t)}</em><ArrowRight size={13}/>
   </button>)}{!shown.length&&<p>{t('No matching regions in this continent.','Bu kıtada eşleşen bölge yok.','Keine passenden Gebiete auf diesem Kontinent.')}</p>}</div>
  </aside>
  <div className="ep-world-main">
   <header className="ep-atlas-map-heading"><span><Compass size={18}/>{scope}</span><div className="ep-explore-actions">{Object.keys(crops).map(name=><button key={name} aria-pressed={scope===name} onClick={()=>onScope(name)}>{name}</button>)}</div></header>
   <div className="ep-world-level-key"><strong>{t('Suggested character levels','Önerilen karakter seviyeleri','Empfohlene Charakterstufen')}</strong><span>{t('Numbers = level range · ? = unknown · City = capital','Sayılar = seviye aralığı · ? = bilinmiyor · Şehir = başkent','Zahlen = Stufenbereich · ? = unbekannt · Stadt = Hauptstadt')}</span></div>
   {islands.length>0&&<div className="ep-world-islands" aria-label={t('Island regions','Ada bölgeleri','Inselgebiete')}><span>{t('Island regions','Ada bölgeleri','Inselgebiete')}</span>{islands.map(z=><button key={z.name} onClick={()=>onExplore(z.name)}><strong>{z.name}</strong><small>{zoneLevelLabel(z.name,t)}</small><ArrowRight size={14}/></button>)}</div>}
   <div className="ep-world-art-shell" role="region" aria-label={t(`${scope} level overview; scroll horizontally on small screens`,`${scope} seviye haritası; küçük ekranda yana kaydır`,`${scope}-Stufenkarte; auf kleinen Bildschirmen seitlich scrollen`)} tabIndex={0}>
    <div className="ep-world-art" data-scope={scope} style={{aspectRatio:aspect,'--world-aspect':aspect} as CSSProperties}>
     <img src={navigation.imagePath} alt={t(`${scope} overview map; region levels are also listed alongside`,`${scope} genel haritası; bölge seviyeleri yandaki listede de var`,`${scope}-Übersichtskarte; die Gebietsstufen stehen auch in der Liste`)} style={{width:`${10000/crop.width}%`,height:`${10000/crop.height}%`,left:`${-100*crop.x/crop.width}%`,top:`${-100*crop.y/crop.height}%`}} onLoad={()=>setReady(true)} onError={()=>{setFailed(true);setReady(false)}}/>
     {ready&&pins.map(p=>{const level=getZoneLevel(p.name),label=zoneLevelLabel(p.name,t),position=worldPinPosition(p,scope);return <button key={p.name} className="ep-world-region-pin" data-level-kind={level?(level.max<=20?'early':level.max<=40?'middle':'high'):'unknown'} style={{left:`${position.x}%`,top:`${position.y}%`}} aria-label={`${p.name} · ${label} · ${t('Open quests','Görevleri aç','Quests öffnen')}`} title={`${p.name} · ${label}. ${zoneLevelNote(p.name,t)}`} onClick={()=>onExplore(p.name)}>
      <span className="ep-world-pin-level">{level?`${level.min}–${level.max}`:isCapitalCity(p.name)?t('City','Şehir','Stadt'):'?'}</span><b>{p.name} · {label}</b>
     </button>})}
     {failed&&<p className="ep-world-art-error">{t('The overview image could not load. Choose a region from the list.','Harita görseli yüklenemedi. Bölgeyi listeden seç.','Die Übersichtskarte konnte nicht geladen werden. Wähle ein Gebiet aus der Liste.')}</p>}
    </div>
   </div>
   <p className="ep-world-level-note">{t('Ranges are guidance, not entry requirements or gathering skill. Most are ForeverDB estimates; Zephras Isle has a Blizzard-published range. Region pins open Quests.','Seviye aralıkları öneridir; giriş şartı veya toplama becerisi değildir. Çoğu ForeverDB tahminidir, Zephras Isle aralığını Blizzard yayımladı. Haritadaki işaretler o bölgenin görevlerini açar.','Die Bereiche sind Empfehlungen, keine Zugangs- oder Sammelanforderungen. Die meisten sind ForeverDB-Schätzungen, der Bereich für Zephras Isle stammt von Blizzard. Kartenmarker öffnen die Quests des Gebiets.')}</p>
  </div>
 </section>;
}
