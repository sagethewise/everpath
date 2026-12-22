import {useEffect} from 'react';
import {useLanguage,type Language} from './language';
import {serverRecord} from './server-record';
import {dungeonMeta,dungeonName,dungeonRoute} from './dungeon-path.mjs';
import {classMeta,classRoute} from './class-path.mjs';
import {SITE,fullTitle,pageMeta,privatePages,recordTitle} from './page-meta.mjs';
const setMeta=(selector:string,value:string)=>document.head.querySelector(selector)?.setAttribute('content',value);
function setTitle(title:string){document.title=title;setMeta('meta[property="og:title"]',title);setMeta('meta[name="twitter:title"]',title)}
/** Item, quest and spell pages are described by the server when opened directly; after a click only the title matters. */
export function applyPageMeta(path:string,language:Language){
 if(serverRecord(path))return; // The server already described this page.
 const dungeon=dungeonName(dungeonRoute(path)??''),guide=classRoute(path);
 const meta=(guide?classMeta(guide):dungeon?dungeonMeta(dungeon):pageMeta[path])?.[language],url=SITE+path;
 setTitle(meta?fullTitle(meta[0]):'Everpath');
 const description=(meta??pageMeta['/'][language])[1];
 for(const selector of ['meta[name="description"]','meta[property="og:description"]','meta[name="twitter:description"]'])setMeta(selector,description);
 setMeta('meta[property="og:url"]',url);
 setMeta('meta[name="robots"]',meta&&!privatePages.includes(path)?'index, follow, max-image-preview:large':'noindex, follow');
 let canonical=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
 if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical)}
 canonical.href=url;
}
/** Names the browser tab after the loaded item, quest or spell. */
export function useRecordTitle(name:string|null|undefined,kind?:'items'|'quests'|'spells'){const {language}=useLanguage();useEffect(()=>{if(name)setTitle(kind?recordTitle(kind,name):fullTitle(name))},[name,kind,language])}
