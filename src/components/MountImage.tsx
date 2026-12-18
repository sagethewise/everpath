import {safeMediaUrl} from '../lib/safe-url.mjs';
import {useEffect,useRef,useState} from 'react';
import type {ForeverMount} from '../data/mounts-imported';
import {GriffinMark} from './GriffinMark';
type Media={id:number;name:string;imageUrl:string|null;source:string|null};
const cache=new Map<number,Media>(),queue=new Map<number,((m:Media|null)=>void)[]>();let scheduled=false;
function enqueue(id:number):Promise<Media|null>{if(cache.has(id))return Promise.resolve(cache.get(id)!);return new Promise(resolve=>{queue.set(id,[...(queue.get(id)??[]),resolve]);if(!scheduled){scheduled=true;setTimeout(()=>void drain(),30)}})}
async function drain(){scheduled=false;const ids=[...queue.keys()].slice(0,8),callbacks=new Map(ids.map(id=>[id,queue.get(id)!]));ids.forEach(id=>queue.delete(id));try{const r=await fetch('/__everpath/mount-media',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids})});if(!r.ok)throw Error('Media unavailable');const j=await r.json();for(const id of ids){const value=(j.images as Media[]).find(m=>m.id===id)??null;if(value)cache.set(id,value);callbacks.get(id)?.forEach(fn=>fn(value))}}catch{for(const cb of callbacks.values())cb.forEach(fn=>fn(null))}finally{if(queue.size&&!scheduled){scheduled=true;setTimeout(()=>void drain(),30)}}}
export function refreshMountImages(){cache.clear();window.dispatchEvent(new Event('everpath:mount-media-refresh'))}
export function MountImage({mount}:{mount:ForeverMount}){
 const root=useRef<HTMLSpanElement>(null),[media,setMedia]=useState<Media|null>(null),[visible,setVisible]=useState(false),[revision,setRevision]=useState(0),[broken,setBroken]=useState(false),[checked,setChecked]=useState(false);
 useEffect(()=>{const target=root.current;if(!target)return;const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){setVisible(true);observer.disconnect()}},{rootMargin:'180px'});observer.observe(target);return()=>observer.disconnect()},[]);
 useEffect(()=>{const refresh=()=>{setBroken(false);setRevision(v=>v+1)};window.addEventListener('everpath:mount-media-refresh',refresh);return()=>window.removeEventListener('everpath:mount-media-refresh',refresh)},[]);
 useEffect(()=>{if(!visible||safeMediaUrl(mount.imageUrl))return;let cancelled=false;setChecked(false);void enqueue(mount.id).then(v=>{if(!cancelled){if(v?.name===mount.name)setMedia(v);setChecked(true)}});return()=>{cancelled=true}},[visible,mount.id,mount.name,mount.imageUrl,revision]);
 const url=safeMediaUrl(mount.imageUrl)||safeMediaUrl(media?.imageUrl);
 return <span ref={root} className="ep-mount-media" title={media?.source||undefined}>{url&&!broken?<img decoding="async" src={url} alt={mount.name} loading="lazy" onError={()=>setBroken(true)}/>:<span className="ep-mount-media-empty"><GriffinMark size={48}/><small>{visible&&!checked?'Loading image…':'Image not supplied'}</small></span>}</span>
}
