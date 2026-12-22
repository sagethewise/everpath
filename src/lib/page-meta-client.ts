import {useEffect} from 'react';
import {useLanguage,type Language} from './language';
import {SITE,fullTitle,pageMeta,privatePages} from './page-meta.mjs';
const setMeta=(selector:string,value:string)=>document.head.querySelector(selector)?.setAttribute('content',value);
function setTitle(title:string){document.title=title;setMeta('meta[property="og:title"]',title);setMeta('meta[name="twitter:title"]',title)}
/** Pages without an entry (items, quests, spells, legal) stay out of search until they are rendered on the server. */
export function applyPageMeta(path:string,language:Language){
 const meta=pageMeta[path]?.[language],url=SITE+path;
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
export function useRecordTitle(name:string|null|undefined){const {language}=useLanguage();useEffect(()=>{if(name)setTitle(fullTitle(name))},[name,language])}
