import {useTranslation} from '../lib/language';
export function DataSourceBand(){
 const t=useTranslation();
 const sources=[
 {name:'Blizzard Game Data API',href:'https://develop.battle.net/documentation/world-of-warcraft',description:t('Official game data, media, recipes and supported market listings.','Resmî oyun verileri, görseller, tarifler ve desteklenen müzayede ilanları.','Offizielle Spieldaten, Medien, Rezepte und unterstützte Auktionsangebote.')},
 {name:'ForeverDB.net',href:'https://foreverdb.net',description:t('Forever-specific quests, NPCs, gathering and recipe references.','Forever’a özgü görev, NPC, toplama ve tarif referansları.','Forever-spezifische Quest-, NPC-, Sammel- und Rezeptreferenzen.')},
 {name:'Efficient Games / EG Link',href:'https://github.com/JIVESCORP/eg-link-output-wowf',description:t('Community-observed interaction coordinates, normalized by Everpath.','Everpath tarafından normalize edilen topluluk etkileşim koordinatları.','Von Everpath normalisierte, beobachtete Interaktionskoordinaten.')},
 {name:'OpenMap',href:'https://github.com/openmap-world/openmap',description:t('Transport directions and directed flight networks.','Ulaşım yönleri ve yönlü uçuş ağları.','Verkehrsrichtungen und gerichtete Flugnetze.')}
 ];
 return <section className="ep-source-band ep-ux2-source-band" aria-labelledby="data-source-band-title">
  <div className="ep-ux2-section-heading"><h2 id="data-source-band-title">{t('Data sources','Veri kaynakları','Datenquellen')}</h2><p>{t('Official and community data, with transparent attribution and known limitations.','Kaynakları ve bilinen sınırlamaları açıkça belirtilen resmî ve topluluk verileri.','Offizielle und Community-Daten mit transparenter Herkunft und bekannten Einschränkungen.')}</p></div>
  <nav className="ep-ux2-source-grid" aria-label={t('Data source references','Veri kaynağı referansları','Datenquellenreferenzen')}>{sources.map(source=><a key={source.name} href={source.href} target="_blank" rel="noopener noreferrer"><strong>{source.name} <span aria-hidden="true">↗</span></strong><small>{source.description}</small></a>)}</nav>
  <p className="ep-ux2-source-license">{t('EG Link: selected, normalized and merged by Everpath.','EG Link: Everpath tarafından seçildi, normalize edildi ve birleştirildi.','EG Link: von Everpath ausgewählt, normalisiert und zusammengeführt.')} <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · OpenMap: <a href="https://github.com/openmap-world/openmap/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT License</a> · <a href="#/coverage" onClick={()=>window.scrollTo(0,0)}>{t("Data coverage","Veri kapsamı","Datenabdeckung")}</a></p>
 </section>;
}
