import {useEffect,useRef,useState} from 'react';
import {ExternalLink,MapPin,RefreshCw,Search,Coins,ShieldCheck} from 'lucide-react';
import {localAtlasZones} from '../data/atlas';
import {normalizeAtlas} from '../lib/atlas-model.mjs';
import reference from '../data/mount-acquisition-reference.json';
import '../styles/acquisition-guide.css';
type Purchase={vendorId:number|null;name:string;zone:string|null;priceCopper:number|null;stack:number|null;seenInForever:boolean|null;sourceLabel:string;sourceKind:string;x?:number|null;y?:number|null;costs?:{name:string|null;quantity:number|null}[]};
type Item={id:number;name:string;requiredLevel:number|null;binding:string|null;newInForever:boolean|null;quality:string|null;status:string;checkedAt:string;sourceUrl:string;sources:Purchase[];speedPercent?:number};
type Response={item:Item;partial:boolean;message:string};
const money=(c:number)=>`${Math.floor(c/10000)}g${c%10000?` ${Math.floor(c%10000/100)}s ${c%100}c`:''}`;
export function MountAcquisitionGuide(){
 const [item,setItem]=useState<Item>(reference),[query,setQuery]=useState(''),[results,setResults]=useState<{id:number;name:string}[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const request=useRef<AbortController|null>(null);useEffect(()=>()=>request.current?.abort(),[]);
 async function lookup(body:object){request.current?.abort();const controller=new AbortController();request.current=controller;setBusy(true);setMessage('');try{const r=await fetch('/__everpath/acquisition',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal});const data=await r.json();if(!r.ok)throw Error(data.error||'Source lookup unavailable');return data}catch(e){if(!controller.signal.aborted)setMessage(e instanceof Error?e.message:'Source lookup unavailable')}finally{if(!controller.signal.aborted)setBusy(false)}}
 async function detail(id:number){const data=await lookup({action:'detail',itemId:id}) as Response|undefined;if(!data)return;setItem(data.item);setResults([]);setMessage(data.message+(data.partial?' Some vendor records could not be inspected.':''))}
 async function search(){const data=await lookup({action:'search',q:query});if(data){setResults(data.items);setMessage(data.items.length?'Choose an item to inspect its source.':'No matching acquisition items returned.')}}
 const saved=item.status==='saved-reference';
 return <section className="ep-acquisition-guide" aria-label="Mount acquisition guide">
  <div className="ep-guide-heading"><div><span className="eyebrow">MOUNT ACQUISITION</span><h2>Know where your next ride comes from.</h2><p>Requirements, seller, place and purchase price — with the source attached.</p></div></div>
  <form className="ep-guide-search" onSubmit={e=>{e.preventDefault();void search()}}><label><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search mount acquisition items" placeholder="Search a mount item by name…" minLength={3} maxLength={100}/></label><button disabled={busy||query.trim().length<3}>Find item</button></form>
  {results.length>0&&<div className="ep-guide-results">{results.map(r=><button key={r.id} disabled={busy} onClick={()=>void detail(r.id)}>{r.name}<small>Item #{r.id} · inspect source</small></button>)}</div>}
  {message&&<p className="ep-guide-status" role="status">{message}</p>}
  <article className="ep-guide-item"><header><div><small>{saved?'SAVED PUBLIC REFERENCE':item.status==='saved-archive'?'SAVED DATABASE RECORD':'API ITEM RECORD'} · ITEM #{item.id}</small><h3>{item.name}</h3></div>{item.newInForever===true&&<span className="ep-guide-new">New in Forever</span>}</header>
   <dl className="ep-guide-facts">{item.requiredLevel!==null&&<div><dt>Required level</dt><dd>{item.requiredLevel}</dd></div>}{item.binding&&<div><dt>Binding</dt><dd>{item.binding}</dd></div>}{item.speedPercent!==undefined&&<div><dt>Movement speed bonus</dt><dd>{item.speedPercent}%</dd></div>}{item.quality&&<div><dt>Quality</dt><dd>{item.quality}</dd></div>}</dl>
   {item.sources.length>0?<div className="ep-guide-sellers">{item.sources.map((s,i)=><section key={`${s.vendorId??s.name}-${i}`}><span className="ep-guide-method"><Coins size={16}/>Buy from a vendor</span><h4>{s.name}</h4>{s.zone&&<p><MapPin size={15}/>{s.zone}</p>}<strong>{s.priceCopper===null?'Purchase price not exposed':money(s.priceCopper)}{s.stack!==null&&s.stack>1?` per purchase of ${s.stack}`:''}</strong>{s.costs?.filter(c=>c.name).map((c,j)=><p key={j}>Also requires {c.quantity??''} {c.name}</p>)}<small>{s.seenInForever===true?'Seen in Forever, reported by the API':s.sourceLabel}</small>{s.zone&&localAtlasZones.some(z=>normalizeAtlas(z.name)===normalizeAtlas(s.zone))&&<a className="ep-atlas-open-link" href={`#/atlas?zone=${encodeURIComponent(s.zone)}${['live-api','saved-archive'].includes(s.sourceKind)&&typeof s.x==='number'&&typeof s.y==='number'?`&mode=npcs&q=${encodeURIComponent(s.name)}`:''}`} >Explore {s.zone} · zone map and notes ↗</a>}<small>Zone reference only. Exact vendor placement is shown only when supplied and mapped.</small></section>)}</div>:<p className="ep-guide-status">This item response has no documented purchase source. We cannot provide a seller, drop, quest or map pin from this record.</p>}
   <footer><span>{saved?'Saved public item-page reference':'API lookup'} · {new Date(item.checkedAt).toLocaleDateString()}</span><button disabled={busy} onClick={()=>void detail(item.id)}><RefreshCw size={14}/>{busy?'Checking…':'Refresh source'}</button></footer>
  </article>
  <p className="ep-guide-footnote"><ShieldCheck size={15}/>{saved?'This sourced example is available without a key. Live item searches and seller checks use your local ForeverDB connection.':'Seller inventories are joined by exact item ID. Missing acquisition fields stay unspecified.'} Purchase prices are vendor prices; they are separate from Auction House asking prices.</p>
  {!saved&&<button className="ep-guide-reference-link" onClick={()=>{request.current?.abort();setBusy(false);setItem(reference);setMessage('');setResults([])}}>Return to the documented Galestrider reference</button>}
 </section>;
}
