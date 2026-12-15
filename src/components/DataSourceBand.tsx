import {useTranslation} from '../lib/language';
export function DataSourceBand(){
 const t=useTranslation();
 return <section className="ep-source-band" aria-labelledby="data-source-band-title">
  <h2 id="data-source-band-title">{t('Data sources','Veri kaynakları','Datenquellen')}</h2>
  <nav aria-label={t('Data source references','Veri kaynağı referansları','Datenquellenreferenzen')}>
   <a href="https://develop.battle.net/documentation/world-of-warcraft" target="_blank" rel="noopener noreferrer">Blizzard Game Data API</a>
   <a className="foreverdb-credit" href="https://foreverdb.net" target="_blank" rel="noopener noreferrer" aria-label="Data by ForeverDB.net">{t('Data by ','Veri kaynağı: ','Daten von ')}<span className="foreverdb-credit-icon" aria-hidden="true">F</span><strong>ForeverDB.net</strong></a>
   <a href="https://warcraft.wiki.gg/wiki/Special:PermanentLink/7002858" target="_blank" rel="noopener noreferrer">Warcraft Wiki · contributors · rev. 7002858</a>
   <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>
   <a href="https://github.com/JIVESCORP/eg-link-output-wowf" target="_blank" rel="noopener noreferrer">Efficient Games / EG Link</a>
   <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>
   <a href="https://github.com/openmap-world/openmap" target="_blank" rel="noopener noreferrer">OpenMap · MIT</a>
  </nav>
  <p>{t('EG Link observations are selected, normalized and merged by Everpath.','EG Link gözlemleri Everpath tarafından seçilir, normalize edilir ve birleştirilir.','EG-Link-Beobachtungen werden von Everpath ausgewählt, normalisiert und zusammengeführt.')}</p>
 </section>;
}
