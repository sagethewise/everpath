import {useTranslation} from '../lib/language';
export type ArchiveFreshness={source:'foreverdb-archive'|'foreverdb-archive-stale';fetchedAt:string};
export type RegionalArchive={count:number;added:number;oldestFetchedAt:string|null;newestFetchedAt:string|null;partial:boolean;truncated:boolean};
type Props={freshness?:ArchiveFreshness|null;pages?:ArchiveFreshness[];archive?:RegionalArchive|null;status?:string;sourceStatus?:Record<string,string>;partial?:boolean;addon?:boolean};
export function AtlasFreshness({freshness,pages,archive,status,sourceStatus,partial,addon}:Props){
 const t=useTranslation();
 const records=[...(freshness?[freshness]:[]),...(pages??[])].filter(r=>Number.isFinite(Date.parse(r.fetchedAt)));
 const dates=[...records.map(r=>r.fetchedAt),...(archive?.oldestFetchedAt?[archive.oldestFetchedAt]:[]),...(archive?.newestFetchedAt?[archive.newestFetchedAt]:[])].filter(v=>Number.isFinite(Date.parse(v))).sort((a,b)=>Date.parse(a)-Date.parse(b));
 const oldest=dates[0],newest=dates[dates.length-1],hasArchive=!!dates.length;
 const stale=hasArchive&&(records.some(r=>r.source==='foreverdb-archive-stale')||Date.now()-Date.parse(oldest)>86400000);
 const unavailable=['unavailable','limited','not-configured'].includes(sourceStatus?.foreverdb??'')||status==='addon-only';
 const label=stale?t('Archived data','Arşiv verisi','Archivdaten'):t('Recent archive','Güncel arşiv','Aktuelles Archiv');
 const format=(v:string)=>new Date(v).toLocaleString();
 if(!hasArchive&&!unavailable&&!addon)return null;
 return <div className="ep-detail-chips" aria-label={t('Data freshness','Veri güncelliği','Datenaktualität')}>
 {hasArchive&&<span title={t('ForeverDB archive · original collection time, not this page load.','ForeverDB arşivi · sayfanın açılış değil, verinin alınma tarihi.','ForeverDB-Archiv · ursprünglicher Abrufzeitpunkt, nicht Seitenaufruf.')}>{label} · {format(oldest)}{newest!==oldest?' – '+format(newest):''}</span>}
 {addon&&<span>{t('Everpath observation','Everpath gözlemi','Everpath-Beobachtung')}</span>}
 {unavailable&&<span>{t('Source unavailable or limited','Kaynak erişilemiyor veya sınırlı','Quelle nicht verfügbar oder begrenzt')}</span>}
 {partial&&<span>{t('Partial coverage','Kısmi kapsam','Teilweise Abdeckung')}</span>}
 </div>;
}
