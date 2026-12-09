import {useEffect,useState}from'react';
import {Info}from'lucide-react';
import {useTranslation}from'../lib/language';
import type{FlightNode,RegionalFlightDirectory}from'../data/world-data-types';
import './regional-flights.css';
type Zone={name:string;continent:string};
export function RegionalFlights({nodes,directory,zones,initialZone,side,onSide}:{nodes:FlightNode[];directory:RegionalFlightDirectory|null;zones:Zone[];initialZone:string;side:'alliance'|'horde';onSide:(side:'alliance'|'horde')=>void}){
 const t=useTranslation();
 const [initial]=useState(()=>{const p=new URLSearchParams(location.hash.split('?')[1]||'');return {region:p.get('flightRegion')||'',master:p.get('departure')||(/^flight:(\d+)$/.exec(p.get('id')||'')?.[1]??'')}});
 const [chosenRegion,setChosenRegion]=useState(initial.region),[chosenMaster,setChosenMaster]=useState(initial.master);
 const catalog=new Map(nodes.map(n=>[n.id,n])),allZones=[...new Map(zones.map(z=>[z.name,z])).values()];
 const legacy=catalog.get(Number(initial.master)),requested=chosenRegion||legacy?.zone||initialZone;
 const entries=directory?.factions[side]??[];
 const availableZones=new Set(entries.map(e=>catalog.get(e.from)?.zone).filter(Boolean));
 const capital=side==='horde'?'Orgrimmar':'Darnassus';
 const fallback=availableZones.has(capital)?capital:allZones.find(z=>availableZones.has(z.name))?.name??initialZone;
 const region=allZones.some(z=>z.name===requested)&&(chosenRegion||availableZones.has(requested))?requested:fallback;
 const masters=entries.map(e=>catalog.get(e.from)).filter((n):n is FlightNode=>!!n&&n.zone===region).sort((a,b)=>(a.hub||a.name).localeCompare(b.hub||b.name));
 const selected=masters.find(n=>String(n.id)===chosenMaster)??masters[0],entry=entries.find(e=>e.from===selected?.id);
 const destinations=(entry?.destinations??[]).map(id=>catalog.get(id)).filter((n):n is FlightNode=>!!n);
 const groups=[...new Set(destinations.map(n=>n.zone))].sort((a,b)=>a.localeCompare(b)).map(zone=>({zone,places:destinations.filter(n=>n.zone===zone).map(n=>n.hub||n.name).sort((a,b)=>a.localeCompare(b))}));
 const continents=['Kalimdor','Eastern Kingdoms','Other regions'];
 const continentName=(name:string)=>name==='Eastern Kingdoms'?t('Eastern Kingdoms','Doğu Krallıkları','Östliche Königreiche'):name==='Other regions'?t('Other regions','Diğer bölgeler','Andere Gebiete'):name;
 const masterName=(n:FlightNode)=>n.npcId?n.name:n.hub||n.name;
 useEffect(()=>{const p=new URLSearchParams(location.hash.split('?')[1]||'');p.set('travelKind','flight');p.set('travelFaction',side);p.set('flightRegion',region);if(selected)p.set('departure',String(selected.id));else p.delete('departure');for(const key of ['id','travelClass','flightTo','flightEvidence','flightRank','flightStanding'])p.delete(key);history.replaceState(null,'',`#/atlas?${p}`)},[side,region,selected?.id]);
 useEffect(()=>{try{sessionStorage.setItem('everpath:coverage:last-view',JSON.stringify({zone:region,mode:'travel',candidates:destinations.length,filtered:destinations.length,visible:destinations.length,mastersVisible:masters.length,pins:0,filtersActive:true,at:new Date().toISOString()}))}catch{}},[region,side,selected?.id,destinations.length,masters.length]);
 return <div className="ep-regional-flights">
 <div className="ep-regional-controls"><label>{t('Faction','Taraf','Fraktion')}<select aria-label={t('Flight faction','Uçuş tarafı','Flugfraktion')} value={side} onChange={e=>onSide(e.target.value as 'alliance'|'horde')}><option value="alliance">Alliance</option><option value="horde">Horde</option></select></label><label>{t('Region','Bölge','Gebiet')}<select aria-label={t('Flight region','Uçuş bölgesi','Fluggebiet')} value={region} onChange={e=>{setChosenRegion(e.target.value);setChosenMaster('')}}>{continents.map(continent=><optgroup key={continent} label={continentName(continent)}>{allZones.filter(z=>z.continent===continent).sort((a,b)=>a.name.localeCompare(b.name)).map(z=><option key={z.name} value={z.name}>{z.name}{availableZones.has(z.name)?'':t(' · no recorded flight point',' · uçuş noktası kaydı yok',' · kein erfasster Flugpunkt')}</option>)}</optgroup>)}</select></label></div>
 <aside className="ep-regional-info" role="note"><Info size={18} aria-hidden="true"/><p>{t('Assumes all normal flight points are unlocked. Destinations may include connections, but stay on the same continent and faction network. Shared points do not connect Alliance and Horde networks.','Genel uçuş ağındaki tüm noktaların açık olduğu varsayılır. Varışlar ara durak içerebilir; aynı kıta ve seçilen tarafın uçuş ağıyla sınırlıdır. Ortak noktalar Alliance ve Horde ağlarını birleştirmez.','Alle normalen Flugpunkte gelten als freigeschaltet. Ziele können Zwischenhalte erfordern, bleiben aber auf demselben Kontinent und im Netz der gewählten Fraktion. Gemeinsame Punkte verbinden Allianz- und Hordenetze nicht.')}</p></aside>
 {masters.length>1&&<div className="ep-regional-masters" role="group" aria-label={t('Flight masters in this region','Bölgedeki uçuş görevlileri','Flugmeister in diesem Gebiet')}>{masters.map(n=><button key={n.id} onClick={()=>setChosenMaster(String(n.id))} aria-pressed={selected?.id===n.id}><strong>{masterName(n)}</strong><span>{n.hub}{n.side==='both'?` · ${t('Shared point','Ortak nokta','Gemeinsamer Punkt')}`:''}</span></button>)}</div>}
 {selected?<section aria-labelledby="flight-destinations-title"><div className="ep-regional-heading"><div><h3>{masterName(selected)}</h3><p>{selected.hub!==masterName(selected)?selected.hub:null}{selected.side==='both'?` · ${t('Shared point','Ortak nokta','Gemeinsamer Punkt')}`:''}</p></div><span>{continentName(selected.continent===1?'Kalimdor':'Eastern Kingdoms')} · {side==='alliance'?'Alliance':'Horde'}</span></div><h4 id="flight-destinations-title">{t('Places you can fly to','Gidebileceğin yerler','Erreichbare Flugziele')} <span>{destinations.length}</span></h4>{groups.length?<dl className="ep-regional-destinations">{groups.map(g=><div key={g.zone}><dt>{g.zone}</dt><dd>{g.places.join(' · ')}</dd></div>)}</dl>:<p className="ep-regional-empty">{t('No destinations are recorded for this point.','Bu nokta için kayıtlı varış bulunmuyor.','Für diesen Punkt sind keine Ziele erfasst.')}</p>}</section>:<p className="ep-regional-empty" role="status">{t('No flight point for this faction is recorded in the selected region.','Bu bölgede seçilen tarafa ait uçuş noktası kaydı bulunmuyor.','Im gewählten Gebiet ist kein Flugpunkt dieser Fraktion erfasst.')}</p>}
 </div>;
}
