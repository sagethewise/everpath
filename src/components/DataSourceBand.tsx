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
  <h2 id="data-source-band-title">{t('Data sources','Veri kaynakları','Datenquellen')}</h2>
  <nav className="ep-ux2-source-grid" aria-label={t('Data source references','Veri kaynağı referansları','Datenquellenreferenzen')}>{sources.map(source=><span className="ep-ux2-source-item" key={source.name}><span className="ep-ux2-source-pipe" aria-hidden="true">|</span><a href={source.href} target="_blank" rel="noopener noreferrer" title={source.description}>{source.name}</a></span>)}</nav>
 </section>;
}
