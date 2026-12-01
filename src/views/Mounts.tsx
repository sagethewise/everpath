// v1.7.1 site search
import {useDialogFocus} from '../lib/dialog-focus';
import {useEffect} from 'react';
import {consumeSearchDestination,SEARCH_EVENT,type SearchDestination} from '../lib/site-search';
import {GriffinMark} from '../components/GriffinMark';
import {useMemo,useRef,useState} from 'react';
import {Check,Heart,Search,BookOpen,SlidersHorizontal} from 'lucide-react';
import {MountImage,refreshMountImages} from '../components/MountImage';
import {MountAcquisitionGuide} from '../components/MountAcquisitionGuide';
import {mountData,type ForeverMount} from '../data/mounts-imported';
import {useCollection} from '../lib/collection';
import {CollectionAcquisition} from '../components/CollectionAcquisition';
import {collectionSummary} from '../lib/collection-reference';
import {useMountCatalog} from '../lib/use-mount-catalog';

type Status='all'|'owned'|'missing'|'wishlist';
export function Mounts(){
 const {has,toggle}=useCollection('mount');
 const [query,setQuery]=useState(''),[status,setStatus]=useState<Status>('all');
 const [detail,setDetail]=useState<ForeverMount|null>(null);
 useEffect(()=>{const apply=(v:SearchDestination|null)=>{if(!v||v.page!=='mounts'||v.kind==='page')return;setStatus('all');setQuery(v.query)};apply(consumeSearchDestination('mounts'));const listener=(e:Event)=>apply((e as CustomEvent<SearchDestination>).detail);window.addEventListener(SEARCH_EVENT,listener);return()=>window.removeEventListener(SEARCH_EVENT,listener)},[]);
 const detailDialog=useRef<HTMLDivElement>(null);useDialogFocus(detailDialog,Boolean(detail),()=>setDetail(null));
 const {mounts,refresh:refreshCatalog,loading:refreshing,catalogMessage}=useMountCatalog();
 const owned=mounts.filter(m=>has('owned',m.id)).length;
 const wished=mounts.filter(m=>has('wishlist',m.id)).length;
 const shown=useMemo(()=>mounts.filter(m=>[m.name,...Object.values(collectionSummary('mount',m))].filter(Boolean).join(' ').toLowerCase().includes(query.toLowerCase().trim())&&(status==='all'||status==='owned'&&has('owned',m.id)||status==='missing'&&!has('owned',m.id)||status==='wishlist'&&has('wishlist',m.id))),[mounts,query,status,has]);
 return <main className="page-body page-body--wide ep-explorer ep-mount-page"><div className="bread">Home › Mounts</div>
  <section className="page-hero ep-mount-hero"><div><span className="eyebrow">EVERPATH · COLLECTION EXPLORER</span><h1>Ride into the <span>unknown.</span></h1><p>Find documented acquisition sources, requirements and vendor prices. Browse every imported mount and keep your collection checklist.</p></div><div className="page-hero-art ep-mount-art" aria-hidden="true"><GriffinMark size={98}/></div></section>
  <section className="ep-mount-index" aria-label="Imported mount catalog"><p className="ep-live-disclaimer">Open a mount to see its teaching item and available acquisition leads. A reference is labelled separately from a live source check.</p>
  <section className="ep-howto"><div className="ep-howto-heading"><BookOpen size={19}/><div><strong>Your Mount Explorer</strong><span>Discover, save and track mounts without guessing where to obtain them.</span></div></div><div className="ep-howto-steps"><div><b>01</b><span><strong>Discover</strong><small>Import the Blizzard Forever catalog.</small></span></div><div><b>02</b><span><strong>Wishlist</strong><small>Save mounts you want to obtain.</small></span></div><div><b>03</b><span><strong>Track</strong><small>Mark collected mounts and see documented sources.</small></span></div></div></section>
  <div className="ep-collection-stats"><div><strong>{mounts.length}</strong><small>Imported mounts</small></div><div><strong>{owned}</strong><small>Collected</small></div><div><strong>{wished}</strong><small>Wishlist</small></div><div><strong>{mounts.length?Math.round(owned/mounts.length*100):0}%</strong><small>Progress</small></div></div>
  {mounts.length===0?<section className="panel ep-empty ep-mount-empty"><GriffinMark size={38}/><h2>Mount catalog not imported</h2><p>The API namespace for Forever mounts has not yet been verified in your local environment. Import results are never replaced with invented examples.</p><code>node --env-file=.env scripts/import-mounts.mjs</code><p className="subtle">If the endpoint is unavailable, the importer stops safely and preserves any existing data.</p></section>:<>
  <div className="ep-explorer-toolbar"><label className="ep-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search mounts, places or sellers…" aria-label="Search mounts"/></label><div className="ep-explorer-status" role="group" aria-label="Collection filter"><SlidersHorizontal size={16}/>{(['all','missing','owned','wishlist'] as const).map(s=><button key={s} className={status===s?'active':''} aria-pressed={status===s} onClick={()=>setStatus(s)}>{s==='all'?'All':s==='missing'?'Missing':s==='owned'?'Collected':'Wishlist'}</button>)}</div></div>
  <div className="ep-catalog-refresh"><button type="button" className="btn btn-outline" onClick={()=>void refreshCatalog()} disabled={refreshing}>{refreshing?'Refreshing…':'Refresh catalog'}</button><button type="button" className="btn btn-outline" onClick={refreshMountImages}>Refresh images</button><p role="status">{catalogMessage}</p></div><p className="ep-live-count">{shown.length} results · {mounts.length} catalog entries · {mountData.namespace}</p>
  {shown.length?<div className="ep-explorer-grid">{shown.map(m=><article className="ep-explorer-card" key={m.id}><button type="button" className="ep-explorer-card__visual" onClick={()=>setDetail(m)} aria-label={`Show details for ${m.name}`}><MountImage mount={m}/></button><div className="ep-explorer-card__body"><small>BLIZZARD MOUNT #{m.id}</small><button className="ep-explorer-card__title" onClick={()=>setDetail(m)}>{m.name}</button><p className="ep-source-card-hint">{collectionSummary('mount',m).method||'Open acquisition details'}{collectionSummary('mount',m).location?` · ${collectionSummary('mount',m).location}`:''}</p><div className="ep-explorer-card__actions"><button aria-pressed={has('wishlist',m.id)} onClick={()=>toggle('wishlist',m.id)} title="Toggle wishlist"><Heart size={17} fill={has('wishlist',m.id)?'currentColor':'none'}/> {has('wishlist',m.id)?'Wishlisted':'Wishlist'}</button><button aria-pressed={has('owned',m.id)} onClick={()=>toggle('owned',m.id)}><Check size={17}/> {has('owned',m.id)?'Collected':'Mark collected'}</button></div></div></article>)}</div>:<div className="panel ep-empty">No mounts match these filters.</div>}
  </>}
  <p className="ep-live-disclaimer">Imported names, descriptions and media are Blizzard metadata. Acquisition conditions and current availability are not verified by the mount index. Collections are stored locally, not synchronized with Battle.net.</p>
  </section>
  <details className="ep-mount-index ep-mount-guide"><summary>Featured source reference · Swift Empyrean Galestrider</summary><MountAcquisitionGuide/></details>
  {detail&&<div className="ep-explorer-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setDetail(null)}}><div ref={detailDialog} className="ep-explorer-dialog" role="dialog" aria-modal="true" aria-label={`${detail.name} details`}><div className="ep-explorer-dialog__header"><span>BLIZZARD MOUNT #{detail.id}</span><button onClick={()=>setDetail(null)} aria-label="Close details">×</button></div><div className="ep-explorer-dialog__content"><div className="ep-explorer-detail-hero"><MountImage mount={detail}/><div><h2>{detail.name}</h2><p>{detail.description||'No description supplied.'}</p></div></div><CollectionAcquisition key={`mount:${detail.id}`} kind="mount" entity={detail}/><div className="ep-explorer-card__actions"><button aria-pressed={has('wishlist',detail.id)} onClick={()=>toggle('wishlist',detail.id)}><Heart size={17}/> {has('wishlist',detail.id)?'Remove wishlist':'Add to wishlist'}</button><button aria-pressed={has('owned',detail.id)} onClick={()=>toggle('owned',detail.id)}><Check size={17}/> {has('owned',detail.id)?'Collected':'Mark collected'}</button></div></div></div></div>}
 </main>
}
