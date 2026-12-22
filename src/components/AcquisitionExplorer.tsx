import {safeProviderUrl} from '../lib/safe-url.mjs';
import {useTranslation} from '../lib/language';
import {useEffect,useRef,useState} from 'react';
import {MapPin, ExternalLink, X, Compass, Info, Layers} from 'lucide-react';
import {acquisitionCatalog,findSources} from '../data/acquisition';
import type {AcquisitionRecord} from '../lib/acquisition.mjs';
import 'leaflet/dist/leaflet.css';
import type {LatLngBoundsExpression,LatLngExpression} from 'leaflet';

function MapPanel({records}:{records:AcquisitionRecord[]}) {
 const t=useTranslation();
 const container=useRef<HTMLDivElement>(null);
 const maps=acquisitionCatalog.maps;
 const candidate=records.find(r=>r.location?.mapId&&maps.some(m=>m.id===r.location?.mapId));
 const selected=maps.find(m=>m.id===candidate?.location?.mapId);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  setReady(false);
  if(!selected||!container.current)return;
  let disposed=false;
  let cleanup:undefined|(()=>void);
  void import('leaflet').then(L=>{
    if(disposed||!container.current)return;
    const bounds:LatLngBoundsExpression=[[0,0],[selected.height,selected.width]];
    const map=L.map(container.current,{crs:L.CRS.Simple,minZoom:-5,maxZoom:2,zoomControl:true,attributionControl:false});
    L.imageOverlay(selected.imagePath,bounds,{alt:selected.zoneName}).addTo(map);
    map.fitBounds(bounds);
    for(const r of records){
      const loc=r.location;
      if(loc?.mapId!==selected.id||loc.x===undefined||loc.y===undefined)continue;
      const point:LatLngExpression=[selected.height*(1-loc.y/100),selected.width*loc.x/100];
      const label=document.createElement('span');label.textContent=`${r.method}: ${r.description||loc.note||selected.zoneName}`;
      L.circleMarker(point,{radius:7,color:'#f6cf8b',fillColor:'#18abc6',fillOpacity:.9,weight:2}).bindPopup(label).addTo(map);
    }
    setReady(true);cleanup=()=>map.remove();
  }).catch(()=>setReady(false));
  return()=>{disposed=true;cleanup?.()};
 },[selected,records]);
 if(!selected)return <div className="ep-map-unavailable"><Compass size={36}/><strong>{t("Interactive map awaiting verified locations","Etkileşimli harita doğrulanmış konumları bekliyor","Interaktive Karte wartet auf bestätigte Orte")}</strong><p>{t("WoW Forever coordinates and legally usable map artwork have not been approved yet. No estimated pins are shown.","Forever koordinatları ve kullanılabilir harita görselleri henüz onaylanmadı. Tahmini işaret gösterilmiyor.","Forever-Koordinaten und nutzbare Kartenbilder sind noch nicht freigegeben. Keine geschätzten Marker.")}</p><small>{t("Source records can still provide confirmed zones and external references.","Kaynak kayıtlarında doğrulanmış bölgeler ve dış bağlantılar bulunabilir.","Quelleneinträge können bestätigte Gebiete und externe Referenzen enthalten.")}</small></div>;
 return <div className="ep-map-stage"><div ref={container} className="ep-leaflet-map" aria-label={selected.zoneName}/>{!ready&&<span className="ep-map-loading">{t("Loading verified zone map…","Doğrulanmış bölge haritası yükleniyor…","Bestätigte Gebietskarte wird geladen…")}</span>}</div>;
}
export function AcquisitionExplorer({entityType,entityId,name,onClose}:{entityType:'item'|'pet';entityId:number;name:string;onClose:()=>void}){
 const t=useTranslation();
 const records=findSources(entityType,entityId);
 const [mode,setMode]=useState<'sources'|'map'>('sources');
 return <div className="modal-backdrop ep-source-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="ep-source-dialog" role="dialog" aria-modal="true" aria-label={`${name} · ${t('Sources','Kaynaklar','Quellen')}`}>
 <header className="ep-source-header"><div><span className="eyebrow">{t("EVERPATH · ACQUISITION EXPLORER","EVERPATH · EDİNME REHBERİ","EVERPATH · BESCHAFFUNGSENTDECKER")}</span><h2>{name}</h2><p>{t("Where to find it — using attributed, reviewed game-version records.","Kaynakları belirtilmiş ve incelenmiş oyun sürümü kayıtlarıyla nerede bulunacağını öğren.","Finde Bezugsorte anhand zugeordneter und geprüfter Spielversionsdaten.")}</p></div><button onClick={onClose} className="ep-source-close" aria-label={t("Close source explorer","Kaynak rehberini kapat","Quellenübersicht schließen")}><X size={21}/></button></header>
 <nav className="ep-source-tabs" aria-label={t('Source explorer views','Kaynak görünümleri','Quellenansichten')}><button className={mode==='sources'?'active':''} onClick={()=>setMode('sources')}><Layers size={16}/> {t("Sources","Kaynaklar","Quellen")}</button><button className={mode==='map'?'active':''} onClick={()=>setMode('map')}><MapPin size={16}/> {t("Map","Harita","Karte")}</button></nav>
 {mode==='sources'?<div className="ep-source-content">{entityType==='item'&&<a className="ep-atlas-open-link" href={`/atlas?mode=gathering&q=${encodeURIComponent(name)}`}>{t("Find gathering zones in the Living Atlas ↗","Atlas üzerinde toplama bölgelerini bul ↗","Sammelgebiete im Atlas finden ↗")}</a>}{records.length?records.map(r=><article className="ep-source-entry" key={r.id}><div className="ep-source-entry-head"><strong>{r.method.replace(/^./,x=>x.toUpperCase())}</strong><span>{r.location?.zoneName||t("Location unspecified","Konum belirtilmedi","Ort nicht angegeben")}</span></div><p>{r.description||t("No further acquisition instructions supplied.","Ek edinme bilgisi sağlanmadı.","Keine weiteren Beschaffungshinweise vorhanden.")}</p><div className={`ep-source-confidence ep-source-confidence--${r.evidenceLevel||'unknown'}`}>{r.evidenceLevel==='forever-verified'?t("✓ Observed in Forever","✓ Forever'da gözlemlendi","✓ In Forever beobachtet"):r.evidenceLevel==='community-report'?t("◌ Community report — verify in-game","◌ Topluluk bildirimi — oyunda doğrula","◌ Community-Bericht – im Spiel prüfen"):r.evidenceLevel==='classic-reference'?t("⚠ Classic reference — not confirmed in Forever","⚠ Classic referansı — Forever'da doğrulanmadı","⚠ Classic-Referenz – in Forever nicht bestätigt"):t("Evidence level not recorded","Kanıt seviyesi kaydedilmedi","Nachweisstufe nicht erfasst")}</div><div className="ep-source-evidence">{t('Source','Kaynak','Quelle')}: <a href={safeProviderUrl(r.sourceUrl)} target="_blank" rel="noopener noreferrer">{r.sourceTitle} <ExternalLink size={12}/></a> · {r.reviewedAt} · {r.license}{r.sourceUrl.startsWith("https://foreverdb.net/")&&<> · </>}</div></article>):<div className="ep-source-empty"><Info size={28}/><h3>{t("Acquisition source not verified yet","Edinme kaynağı henüz doğrulanmadı","Bezugsquelle noch nicht bestätigt")}</h3><p>{t("Blizzard currently provides the item or pet identity, but this build has no reviewed vendor, gathering, drop, quest or zone data for this entry. We won't guess a location.","Blizzard eşya veya pet kimliğini sağlıyor ancak bu kaydın incelenmiş satıcı, toplama, düşme, görev veya bölge verisi yok. Konum tahmin etmiyoruz.","Blizzard liefert die Identität, aber für diesen Eintrag fehlen geprüfte Händler-, Sammel-, Beute-, Quest- oder Gebietsdaten. Wir raten keine Orte.")}</p><div className="ep-source-research"><strong>{t("Where to research next","Araştırılabilecek kaynaklar","Weitere Recherchequellen")}</strong><a href={entityType==='item'?'https://foreverdb.net/developers':'https://forever.wowfun.fyi/en/pets/'} target="_blank" rel="noopener noreferrer">{entityType==='item'?t('ForeverDB gathering and vendor data ↗','ForeverDB toplama ve satıcı verileri ↗','ForeverDB: Sammel- und Händlerdaten ↗'):t('WoWFun Forever pet source directory ↗','WoWFun Forever yoldaş kaynakları ↗','WoWFun: Haustierquellen ↗')}</a><small>{t("External community reference only. Availability and locations may be unverified.","Yalnızca dış topluluk referansı. Bulunabilirlik ve konum doğrulanmamış olabilir.","Nur externe Community-Referenz. Verfügbarkeit und Orte können unbestätigt sein.")}</small></div></div>}</div>:<MapPanel records={records}/>}
 <footer className="ep-source-footer">{records.length} {t('reviewed sources','incelenmiş kaynak','geprüfte Quellen')}</footer>
 </section></div>
}
