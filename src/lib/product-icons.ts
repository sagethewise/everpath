import {safeMediaUrl} from './safe-url.mjs';
import {useEffect,useState} from 'react';
import {itemIcon} from '../data/material-media';
const cache=new Map<number,string|null>();
export function useProductIcons(ids:number[]){
 const [icons,setIcons]=useState<Record<number,string|null>>({});const key=[...new Set(ids.filter(id=>!itemIcon(id)))].sort((a,b)=>a-b).join(',');
 useEffect(()=>{let stopped=false;const controller=new AbortController();const requested=key?key.split(',').map(Number):[];const publish=()=>{if(!stopped)setIcons(Object.fromEntries(requested.filter(id=>cache.has(id)).map(id=>[id,cache.get(id)??null])))};publish();void(async()=>{const missing=requested.filter(id=>!cache.has(id));for(let i=0;i<missing.length&&!stopped;i+=12){try{const r=await fetch('/__everpath/item-media',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids:missing.slice(i,i+12)}),signal:controller.signal});if(!r.ok)break;const j=await r.json() as {icons:Record<string,string|null>};const batch=new Set(missing.slice(i,i+12));for(const [id,icon] of Object.entries(j.icons)){const numeric=Number(id),url=safeMediaUrl(icon);if(batch.has(numeric)&&String(numeric)===id&&url)cache.set(numeric,url);}publish()}catch{break}}})();return()=>{stopped=true;controller.abort()}},[key]);return icons;
}
