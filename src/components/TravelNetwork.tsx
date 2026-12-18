import {AddonObservations,type AddonObservationGroup} from './AddonObservations';
import {useEffect,useState} from 'react';
import {useTranslation} from '../lib/language';
import {transportOrigins,transportDepartures} from '../lib/transport-departures.mjs';
import type {TransportService,PortalDestination,FlightNode,RegionalFlightDirectory} from '../data/world-data-types';
import {RegionalFlights}from'./RegionalFlights';
import {LookupState}from'./AtlasDetailParts';
import './travel-network.css';
const initialTravel=()=>{const p=new URLSearchParams(location.hash.split('?')[1]||'');return {kind:['ship','flight','air','tram','portal'].includes(p.get('travelKind')||'')?p.get('travelKind')!:'flight',side:['alliance','horde'].includes(p.get('travelFaction')||'')?p.get('travelFaction')!:'all',origin:(p.get('departure')||'').slice(0,80)}};
export function TravelNetwork({addonObservations,services,portals,nodes,directory,zones,initialZone,loading,error,retry}:{addonObservations?:AddonObservationGroup;services:TransportService[];portals:PortalDestination[];nodes:FlightNode[];directory:RegionalFlightDirectory|null;zones:{name:string;continent:string}[];initialZone:string;loading:boolean;error:string;retry:()=>void}){
 const t=useTranslation(),[initial]=useState(initialTravel),[kind,setKind]=useState(initial.kind),[side,setSide]=useState(initial.side),[port,setPort]=useState(initial.kind==='flight'?'':initial.origin),[query,setQuery]=useState('');
 const names={ship:t('Ships & ferries','Gemi ve feribot','Schiffe & Fähren'),flight:t('Flight points','Uçuş noktaları','Flugpunkte'),air:t('Zeppelins & airships','Zeplin ve hava gemisi','Zeppeline & Luftschiffe'),tram:t('Tram','Tramvay','Straßenbahn'),portal:t('Mage portals','Büyücü portalları','Magierportale')};
 const sides={alliance:'Alliance',horde:'Horde',both:t('Both factions','İki taraf','Beide Fraktionen'),unknown:t('Faction unconfirmed','Taraf doğrulanmadı','Fraktion unbestätigt')};
 const origins=transportOrigins(services,{kind,side});
 const origin=port==='all'?'all':origins.some(o=>o.id===port)?port:origins.find(o=>o.zone===initialZone)?.id??'';
 const rows=transportDepartures(services,{kind,side,origin,destination:query});
 const current=origins.find(o=>o.id===origin);
 const pier=(key:string)=>key==='north-pier'?t('North pier','Kuzey iskelesi','Nördlicher Anleger'):key==='middle-pier'?t('Middle pier','Orta iskele','Mittlerer Anleger'):key==='south-pier'?t('South pier','Güney iskelesi','Südlicher Anleger'):t('Exact boarding point unconfirmed','Kesin biniş noktası doğrulanmadı','Genauer Einstiegspunkt unbestätigt');
 useEffect(()=>{const p=new URLSearchParams(location.hash.split('?')[1]||'');p.set('travelKind',kind);if(kind!=='flight'){p.set('travelFaction',side);for(const key of ['flightRegion','travelClass','flightTo','flightEvidence','flightRank','flightStanding'])p.delete(key);if(origin)p.set('departure',origin);else p.delete('departure')}history.replaceState(null,'',`#/atlas?${p}`)},[kind,side,origin]);
 useEffect(()=>{if(loading||kind==='flight')return;try{const count=kind==='portal'?portals.length:rows.length;sessionStorage.setItem('everpath:coverage:last-view',JSON.stringify({zone:current?.zone??initialZone,mode:'travel',candidates:kind==='portal'?portals.length:transportDepartures(services,{kind,side,origin}).length,filtered:count,visible:count,pins:0,filtersActive:Boolean(side!=='all'||query||origin&&origin!=='all'),at:new Date().toISOString()}))}catch{}},[loading,kind,side,origin,query,services,portals.length,rows.length,current?.zone,initialZone]);
 return <section className="ep-travel-network" aria-labelledby="transport-heading">
 <h2 id="transport-heading">{kind==='flight'?t('Flight masters','Uçuş görevlileri','Flugmeister'):t('Departure guide','Kalkış rehberi','Abfahrtsübersicht')}</h2>
 <div className="ep-travel-tabs" role="group" aria-label={t('Travel method','Ulaşım yöntemi','Reiseart')}>{Object.entries(names).map(([id,name])=><button key={id} aria-pressed={kind===id} onClick={()=>{setKind(id);setQuery('')}}>{name}</button>)}</div>
 {kind!=='flight'&&<div className="ep-travel-controls">
 {kind!=='portal'&&<label>{t('My faction','Tarafım','Meine Fraktion')}<select aria-label={t('Travel faction','Ulaşım tarafı','Reisefraktion')} value={side} onChange={e=>{setSide(e.target.value);setPort('')}}><option value="all">{t('All factions','Tüm taraflar','Alle Fraktionen')}</option><option value="alliance">Alliance</option><option value="horde">Horde</option></select></label>}
 {kind!=='portal'&&<label>{t('I am departing from','Bulunduğum yer / kalkış','Mein Abfahrtsort')}<select aria-label={t('Departure point','Kalkış noktası','Abfahrtsort')} value={origin} disabled={loading} onChange={e=>{setPort(e.target.value);setQuery('')}}><option value="">{t('Choose your departure point','Kalkış noktanı seç','Abfahrtsort wählen')}</option><option value="all">{t('All departure points','Tüm kalkış noktaları','Alle Abfahrtsorte')}</option>{origins.map(o=><option key={o.id} value={o.id}>{o.name} · {o.zone}</option>)}</select></label>}
 {kind!=='flight'&&kind!=='portal'&&<label>{t('Destination filter (optional)','Varış filtresi (isteğe bağlı)','Zielfilter (optional)')}<input type="search" aria-label={t('Filter destinations','Varış noktalarını filtrele','Ziele filtern')} value={query} maxLength={120} onChange={e=>setQuery(e.target.value)} placeholder={t('Show every destination','Tüm varışları göster','Alle Ziele anzeigen')}/></label>}
 </div>}
 {kind==='ship'&&<div className="ep-travel-quick" aria-label={t('Popular departure ports','Sık kullanılan kalkış limanları','Häufige Abfahrtshäfen')}>{origins.filter(o=>['menethil','auberdine','stormwind'].includes(o.id)).map(o=><button key={o.id} aria-pressed={origin===o.id} onClick={()=>{setPort(o.id);setQuery('')}}>{o.name}</button>)}</div>}
 <LookupState loading={loading} error={error} retry={retry}/>
 {kind==='flight'&&<AddonObservations group={addonObservations} kind="travel"/>}
 {!loading&&!error&&kind==='flight'&&<RegionalFlights nodes={nodes} directory={directory} zones={zones} initialZone={initialZone} side={side==='horde'?'horde':'alliance'} onSide={setSide}/>}
 {!loading&&!error&&!['flight','portal'].includes(kind)&&<>
 <div className="ep-travel-results-title"><h3>{current?`${current.name} ${t('departures','kalkışları','Abfahrten')}`:origin==='all'?t('All departures','Tüm kalkışlar','Alle Abfahrten'):t('Where are you boarding?','Nereden bineceksin?','Wo steigst du ein?')}</h3>{origin&&<p role="status">{rows.length} {t('departure options','kalkış seçeneği','Abfahrtsmöglichkeiten')}</p>}</div>
 <div className="ep-travel-grid">{rows.map(r=><article key={r.id} data-departure-id={r.id} className="ep-travel-card">
 <div className="ep-travel-card-top"><span>{r.kind==='ship'?names.ship:r.kind==='tram'?names.tram:names.air}</span><span>{sides[r.side as keyof typeof sides]}</span></div>
 <p className="ep-travel-from">{t('From','Kalkış','Von')}: <strong>{r.from.name}</strong></p>
 <p className="ep-travel-next-label">{t('Next stop','Sonraki durak','Nächster Halt')}</p><h4>{r.next.name}</h4><small>{r.next.zone}</small>
 <p className="ep-travel-boarding"><strong>{t('Boarding','Biniş','Einstieg')}: {pier(r.boarding.landmark)}</strong>{r.boarding.landmark!=='unconfirmed'&&<small>{t('Direction based on the recorded dock positions','Yön, kayıtlı iskele konumlarına göre','Richtung anhand aufgezeichneter Anlegerpositionen')}</small>}</p>
 {r.vehicleName&&<p>{t('Look for','Araç adı','Fahrzeugname')}: {r.vehicleName}</p>}
 {r.continuations.length>0&&<p className="ep-travel-stay"><strong>{t('Stay aboard for','Aynı gemide devam et','An Bord bleiben für')}:</strong> {r.continuations.map(s=>s.name).join(' → ')}</p>}
 {r.cyclic&&<p className="ep-travel-note">{t('One-way loop','Tek yönlü çevrim','Einbahn-Rundkurs')}: {r.sequence.map(s=>s.name).join(' → ')} → {r.from.name}</p>}
 </article>)}</div>
 {!rows.length&&origin&&<p role="status">{t('No matching departures in the connected sources. Clear the destination filter or choose another port.','Bağlı kaynaklarda eşleşen kalkış yok. Varış filtresini temizle veya başka liman seç.','Keine passenden Abfahrten in den angebundenen Quellen. Zielfilter löschen oder anderen Hafen wählen.')}</p>}
 <p className="ep-travel-note">{t('Current source scope; not a live timetable. Unverified pier names, numbers and waiting times remain unknown.','Mevcut kaynak kapsamıdır; canlı sefer tarifesi değildir. Doğrulanmamış iskele adları, numaraları ve bekleme süreleri bilinmiyor olarak kalır.','Aktueller Quellenumfang; kein Live-Fahrplan. Unbestätigte Anlegernamen, Nummern und Wartezeiten bleiben unbekannt.')}</p>
 <details className="ep-travel-archive"><summary>{t('Earlier route reference','Önceki rota referansı','Ältere Routenreferenz')}</summary><p>{t('The older direct Menethil–Auberdine reference is retained in the audit. It is not offered as a separate departure beside the Southshore loop.','Eski doğrudan Menethil–Auberdine kaydı denetimde korunuyor. Southshore çevriminin yanında ayrı bir kalkış olarak sunulmuyor.','Die ältere direkte Menethil–Auberdine-Referenz bleibt in der Prüfung erhalten. Sie wird nicht zusätzlich zum Southshore-Rundkurs angeboten.')}</p></details>
 </>}
 {!loading&&!error&&kind==='portal'&&<><h3>{names.portal}</h3><p>{t('Ask a mage to create a portal. The departure is wherever the mage casts it; these are not permanent harbor portals.','Bir büyücüden portal açmasını iste. Kalkış, büyücünün büyüyü yaptığı yerdir; bunlar limanlardaki kalıcı portallar değildir.','Einen Magier um ein Portal bitten. Ausgangspunkt ist der Zauberort; keine permanenten Hafenportale.')}</p><ul className="ep-travel-portals">{portals.map(p=><li key={p.id}><strong>{p.destination}</strong><span>{t('Mage required · training level','Büyücü gerekli · eğitim seviyesi','Magier erforderlich · Ausbildungsstufe')} {p.requiredLevel??'?'}</span></li>)}</ul></>}
 </section>;
}
