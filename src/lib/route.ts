import {normalizeAtlasHash} from './atlas-route.mjs';
import {movedAddress,recordAddress} from './main-site.mjs';
// Everpath uses real page addresses (/items/19019). Older links used #/items/19019.
const ROUTE_EVENT='everpath:route';
const normalize=(path:string)=>{const next=normalizeAtlasHash('#'+path).slice(1);return recordAddress(next)??next};
function savedLanguage(){const known=(v:string|null)=>v==='tr'||v==='de'||v==='en'?v:null;try{return known(routeParams().get('lang'))??known(localStorage.getItem('everpath:language'))??'en'}catch{return 'en'}}
/** Dungeon and class pages live on the main site. */
const moved=(path:string)=>movedAddress(path,savedLanguage());
export const currentRoute=()=>location.pathname+location.search;
export const routeParams=()=>new URLSearchParams(location.search);
export function replaceRoute(path:string){history.replaceState(null,'',path)}
/** keepPosition: for a choice inside the page that has its own address, such as a dungeon in the list. */
export function goTo(path:string,keepPosition=false){
 const next=new URL(normalize(path),location.origin),away=moved(next.pathname+next.search);
 if(away){location.assign(away);return}
 if(next.pathname+next.search===currentRoute())return;
 const newPage=next.pathname!==location.pathname;
 history.pushState(null,'',next.pathname+next.search);
 window.dispatchEvent(new Event(ROUTE_EVENT));
 if(newPage&&!keepPosition)window.scrollTo(0,0);
}
export function onRouteChange(listener:()=>void){window.addEventListener(ROUTE_EVENT,listener);return()=>window.removeEventListener(ROUTE_EVENT,listener)}

/** Moves saved #/ links to their real address, keeping any other query such as ?lang. */
function upgradeAddress(){
 const legacy=location.hash.startsWith('#/');
 const url=new URL(legacy?location.hash.slice(1):currentRoute(),location.origin);
 if(legacy)for(const [key,value] of routeParams())if(!url.searchParams.has(key))url.searchParams.set(key,value);
 const path=normalize(url.pathname+url.search);
 const away=moved(path);
 if(away){location.replace(away);return}
 if(legacy||path!==currentRoute())replaceRoute(path);
}
/** Opens ordinary links without reloading. Static guides (/tr/atlas) and files still load normally. */
const isAppPath=(path:string)=>!/^\/(?:tr|en|de)(?:\/|$)|^\/(?:api|__everpath)\/|\.[a-z0-9]+$/i.test(path);
function openLink(e:MouseEvent){
 if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!(e.target instanceof Element))return;
 const link=e.target.closest<HTMLAnchorElement>('a[href]');
 if(!link||(link.target&&link.target!=='_self')||link.hasAttribute('download')||link.origin!==location.origin)return;
 if(link.hash&&!link.hash.startsWith('#/'))return;
 const path=link.hash?link.hash.slice(1):link.pathname+link.search;
 if(!isAppPath(path.split('?')[0]))return;
 e.preventDefault();goTo(path);
}
export function startRouter(){
 upgradeAddress();
 document.addEventListener('click',openLink);
 window.addEventListener('popstate',()=>{upgradeAddress();window.dispatchEvent(new Event(ROUTE_EVENT))});
}
