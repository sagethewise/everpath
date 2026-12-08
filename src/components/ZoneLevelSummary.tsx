import {getZoneLevel,zoneLevelLabel,zoneLevelReference} from '../data/zone-levels';
import {useTranslation} from '../lib/language';
import './zone-level-summary.css';

export function ZoneLevelSummary({name}:{name:string}) {
 const t=useTranslation(),range=getZoneLevel(name),city=zoneLevelLabel(name)==='Capital city';
 return <div className="ep-zone-level-summary" aria-label={t(`${name} level guidance`,`${name} seviye bilgisi`,`${name} Stufenempfehlung`)}>
  <strong>{range?t(`Recommended levels ${range.min}–${range.max}`,`Önerilen seviye ${range.min}–${range.max}`,`Empfohlene Stufen ${range.min}–${range.max}`):city?t('Capital city','Başkent','Hauptstadt'):t('Levels unknown','Seviye bilinmiyor','Stufen unbekannt')}</strong>
  <span>{range?(range.provenance==='blizzard'?t('Blizzard range','Blizzard aralığı','Blizzard-Bereich'):t('ForeverDB estimate','ForeverDB tahmini','ForeverDB-Schätzung')):city?t('City services','Şehir hizmetleri','Stadtdienste'):t('No published range','Yayımlanmış aralık yok','Kein veröffentlichter Bereich')}{range&&<> · {t('Not an entry requirement','Giriş şartı değil','Keine Zugangsvoraussetzung')}</>} · <a href={zoneLevelReference.url} target="_blank" rel="noreferrer">{t('Source','Kaynak','Quelle')} ↗</a></span>
 </div>;
}
