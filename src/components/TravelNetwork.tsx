import {useState} from 'react';
import {useTranslation} from '../lib/language';
import type {TransportRoute,PortalDestination} from '../data/world-data-types';
import './travel-network.css';
export function TravelNetwork({routes,portals,onZone}:{routes:TransportRoute[];portals:PortalDestination[];onZone:(zone:string)=>void}){
 const t=useTranslation(),[kind,setKind]=useState('all'),[side,setSide]=useState('all'),[query,setQuery]=useState('');
 const names={ship:t('Ship / ferry','Gemi / feribot','Schiff / Fähre'),zeppelin:t('Zeppelin','Zeplin','Zeppelin'),airship:t('Airship','Hava gemisi','Luftschiff'),tram:t('Tram','Tramvay','Straßenbahn'),portal:t('Mage portal','Büyücü portalı','Magierportal')};
 const sides={alliance:'Alliance',horde:'Horde',both:t('Both factions','İki taraf','Beide Fraktionen'),unknown:t('Faction unknown','Taraf bilinmiyor','Fraktion unbekannt')};
 const search=query.trim().toLocaleLowerCase();
 const visible=routes.filter(r=>(kind==='all'||r.kind===kind)&&(side==='all'||r.side===side||r.side==='both'||r.side==='unknown')&&r.stops.some(s=>`${s.name} ${s.zone}`.toLocaleLowerCase().includes(search)));
 const ps=kind==='all'||kind==='portal'?portals.filter(p=>p.name.toLocaleLowerCase().includes(search)):[];
 return <section className="ep-travel-network" aria-labelledby="transport-heading">
 <h2 id="transport-heading">{t('Ships, zeppelins & portals','Gemiler, zeplinler ve portallar','Schiffe, Zeppeline & Portale')}</h2>
 <p>{t('Find the departure, destination and intermediate stops. Select a flight master on the atlas below for recorded flight connections.','Kalkış, varış ve ara durakları bul. Kaydedilen uçuş bağlantıları için aşağıdaki atlasta bir uçuş görevlisi seç.','Start, Ziel und Zwischenhalte finden. Für aufgezeichnete Flugverbindungen unten einen Flugmeister auswählen.')}</p>
 <div className="ep-travel-controls">
 <label>{t('Transport','Ulaşım türü','Verkehrsmittel')}<select aria-label={t('Transport type','Ulaşım türü','Verkehrsmittel')} value={kind} onChange={e=>setKind(e.target.value)}><option value="all">{t('All transport','Tüm ulaşım türleri','Alle Verkehrsmittel')}</option>{Object.entries(names).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
 <label>{t('Faction','Taraf','Fraktion')}<select aria-label={t('Transport faction','Ulaşım tarafı','Verkehrsfraktion')} value={side} onChange={e=>setSide(e.target.value)}><option value="all">{t('All factions','Tüm taraflar','Alle Fraktionen')}</option><option value="alliance">Alliance</option><option value="horde">Horde</option></select></label>
 <label>{t('Departure or destination','Kalkış veya varış','Start oder Ziel')}<input type="search" aria-label={t('Search transport stops','Ulaşım duraklarında ara','Verkehrshalte durchsuchen')} value={query} maxLength={120} onChange={e=>setQuery(e.target.value)} placeholder="Auberdine, Zephras Isle…"/></label>
 </div>
 <p className="ep-travel-note">{t('All regions · client-reference stop order; return trips, dock coordinates and schedules remain unverified. Unknown faction entries remain visible.','Tüm bölgeler · istemci referansındaki durak sırası; dönüş seferleri, iskele koordinatları ve tarifeler henüz doğrulanmadı. Tarafı bilinmeyen kayıtlar görünür kalır.','Alle Gebiete · Haltereihenfolge laut Client-Referenz; Rückfahrten, Anlegerkoordinaten und Fahrpläne unbestätigt. Einträge unbekannter Fraktion bleiben sichtbar.')}</p>
 <p role="status">{visible.length} {t('transport services','ulaşım hattı','Verkehrslinien')} · {ps.length} {t('portal destinations','portal varış noktası','Portalziele')}</p>
 <div className="ep-travel-grid">{visible.map(r=><article key={r.id} data-transport-id={r.id} className="ep-travel-card">
 <div className="ep-travel-card-top"><strong>{names[r.kind]}</strong><span>{sides[r.side]}</span></div>
 <ol aria-label={t('Stops in source order','Kaynak sırasıyla duraklar','Halte in Quellreihenfolge')}>{r.stops.map((s,i)=><li key={`${s.name}:${i}`}><button onClick={()=>onZone(s.zone)}>{s.name}</button><small>{s.zone}</small></li>)}</ol>
 {r.availability==='legacy-unconfirmed'&&<p className="ep-travel-legacy">{t('Legacy direct service · current operation unconfirmed. See the Southshore service as well.','Eski doğrudan hat · güncel sefer durumu doğrulanmadı. Southshore duraklı hattı da kontrol et.','Ältere Direktlinie · aktueller Betrieb unbestätigt. Auch die Linie über Southshore prüfen.')}</p>}
 <small>{t('Client reference','İstemci referansı','Client-Referenz')} · {r.checkedAt}</small> <a href={r.sourceUrl} target="_blank" rel="noreferrer">ForeverDB ↗</a>
 </article>)}</div>
 {ps.length>0&&<><h3>{names.portal}</h3><p>{t('A mage creates the origin portal. These are observed trainer spells, not permanent portals at a fixed departure point.','Kalkış portalını bir büyücü açar. Bunlar eğitmenlerde gözlemlenen büyülerdir; sabit kalkış noktasındaki kalıcı portallar değildir.','Ein Magier erzeugt das Ausgangsportal. Dies sind bei Lehrern beobachtete Zauber, keine permanenten Portale mit festem Ausgangspunkt.')}</p><ul className="ep-travel-portals">{ps.map(p=><li key={p.id}><strong>{p.destination}</strong><span>{t('Mage required','Büyücü gerekli','Magier erforderlich')} · {t('Training level','Eğitim seviyesi','Ausbildungsstufe')} {p.requiredLevel??'?'}</span><a href={p.sourceUrl} target="_blank" rel="noreferrer">EG Link · #{p.id} ↗</a></li>)}</ul></>}
 {!visible.length&&!ps.length&&<p>{t('No matching reference. Try another place or transport type.','Eşleşen referans yok. Başka yer veya ulaşım türü dene.','Keine passende Referenz. Anderen Ort oder anderes Verkehrsmittel versuchen.')}</p>}
 </section>;
}
