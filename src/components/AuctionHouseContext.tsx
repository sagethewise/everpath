import '../material-price.css';
import {houseAccess,houseLabel} from '../lib/auction-house.mjs';
export type AuctionHouse={id:number;name:string;city?:string|null};
export function AuctionHouseContext({house,region,rulesetId}:{house:AuctionHouse|undefined;region?:string;rulesetId?:number}){
 if(!house)return null;const access=houseAccess(house);
 return <details className="ep-house-context"><summary>{houseLabel(house)} · {house.city||access.places.join(' / ')||'Location not reported'}</summary><p>{region?.toUpperCase()||'Configured region'} · Ruleset #{rulesetId??'?'} · API house #{house.id}</p>{house.city?<p>City reported by the API: {house.city}</p>:<><p>City for this exact API market ID is not reported.</p>{access.places.length>0&&<p>Traditional access places: <strong>{access.places.join(' · ')}</strong>.</p>}<small>These city names are a location reference. They do not identify which repeated API house belongs to your current game market.</small><a href="https://foreverdb.net/guide/making-money" target="_blank" rel="noreferrer">Location reference ↗</a></>}</details>
}
