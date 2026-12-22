import {useTranslation} from '../lib/language';
import {houseAccess,houseLabel} from '../lib/auction-house.mjs';
export type AuctionHouse={id:number;name:string;city?:string|null};
export function AuctionHouseContext({house,region,rulesetId}:{house:AuctionHouse|undefined;region?:string;rulesetId?:number}){
 const t=useTranslation();if(!house)return null;const access=houseAccess(house);
 return <details className="ep-house-context"><summary>{houseLabel(house)} · {house.city||access.places.join(' / ')||t('Location not reported','Konum bildirilmedi','Ort nicht gemeldet')}</summary>{house.city?<p>{t('City','Şehir','Stadt')}: {house.city}</p>:<><p>{t('The source does not say which city this auction house belongs to.','Kaynak bu müzayedenin hangi şehre ait olduğunu belirtmiyor.','Die Quelle nennt die Stadt dieses Auktionshauses nicht.')}</p>{access.places.length>0&&<p>{t('Usual places','Bilinen yerler','Übliche Orte')}: <strong>{access.places.join(' · ')}</strong></p>}</>}<small>{region?.toUpperCase()} · #{house.id}{rulesetId?` · ${t('ruleset','kural seti','Regelwerk')} ${rulesetId}`:''}</small></details>
}
