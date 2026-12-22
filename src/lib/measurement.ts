import {inject,type BeforeSendEvent} from '@vercel/analytics';
import {injectSpeedInsights} from '@vercel/speed-insights';
import {onRouteChange} from './route';
/** Groups /items/19019 and /items/2840 as one kind of page. */
const routeName=()=>location.pathname.replace(/^\/(items|quests|spells)\/\d+$/,'/$1/[id]');
/** Searches and map positions stay on the visitor's device. */
const withoutQuery=<T extends {url:string}>(event:T):T=>({...event,url:event.url.split(/[?#]/)[0]});
/** Visitor and speed numbers for the live site only, so previews and local work do not use up the quota. */
export function startMeasurement(){
 if(location.hostname!=='everpath.zindangunlukleri.com')return;
 inject({beforeSend:(event:BeforeSendEvent)=>withoutQuery(event)});
 // The free allowance of 10,000 events is shared with the main site, so half of the visits are measured.
 const speed=injectSpeedInsights({route:routeName(),sampleRate:.5,beforeSend:event=>withoutQuery(event)});
 onRouteChange(()=>speed?.setRoute(routeName()));
}
