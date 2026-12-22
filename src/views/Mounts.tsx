import {useTranslation} from '../lib/language';
// v1.7.1 site search
import {useDialogFocus} from '../lib/dialog-focus';
import {useEffect} from 'react';
import {consumeSearchDestination,SEARCH_EVENT,type SearchDestination} from '../lib/site-search';
import {GriffinMark} from '../components/GriffinMark';
import {useMemo,useRef,useState} from 'react';
import {Check,Heart,Search} from 'lucide-react';
import {RecordCard,RecordCards} from '../components/RecordCard';
import {recordText} from '../lib/atlas-labels';
import {uiMessage} from '../lib/ui-messages';
import {MountImage} from '../components/MountImage';
import type {ForeverMount} from '../data/mounts-imported';
import {useCollection} from '../lib/collection';
import {CollectionAcquisition} from '../components/CollectionAcquisition';
import {collectionSummary} from '../lib/collection-reference';
import {useMountCatalog} from '../lib/use-mount-catalog';

type Status='all'|'owned'|'missing'|'wishlist';
export function Mounts(){
 const t=useTranslation();
 const {has,toggle}=useCollection('mount');
 const [query,setQuery]=useState(''),[status,setStatus]=useState<Status>('all');
 const [detail,setDetail]=useState<ForeverMount|null>(null);
 useEffect(()=>{const apply=(v:SearchDestination|null)=>{if(!v||v.page!=='mounts'||v.kind==='page')return;setStatus('all');setQuery(v.query)};apply(consumeSearchDestination('mounts'));const listener=(e:Event)=>apply((e as CustomEvent<SearchDestination>).detail);window.addEventListener(SEARCH_EVENT,listener);return()=>window.removeEventListener(SEARCH_EVENT,listener)},[]);
 const detailDialog=useRef<HTMLDivElement>(null);useDialogFocus(detailDialog,Boolean(detail),()=>setDetail(null));
 const {mounts,refresh:refreshCatalog,loading:refreshing,catalogMessage,missing}=useMountCatalog();
 const owned=mounts.filter(m=>has('owned',m.id)).length;
 const wished=mounts.filter(m=>has('wishlist',m.id)).length;
 const shown=useMemo(()=>mounts.filter(m=>[m.name,...Object.values(collectionSummary('mount',m))].filter(Boolean).join(' ').toLowerCase().includes(query.toLowerCase().trim())&&(status==='all'||status==='owned'&&has('owned',m.id)||status==='missing'&&!has('owned',m.id)||status==='wishlist'&&has('wishlist',m.id))),[mounts,query,status,has]);
 return <main className="page-body page-body--wide ep-explorer ep-mount-page"><div className="bread">{t("Home › Mounts","Ana sayfa › Binekler","Startseite › Reittiere")}</div>
  <section className="page-hero ep-mount-hero"><div><span className="eyebrow">{t("EVERPATH · COLLECTION EXPLORER","EVERPATH · KOLEKSİYON KEŞFİ","EVERPATH · SAMMLUNGSENTDECKER")}</span><h1>{t('Ride into the ','Yol al ','Reite ins ')}<span>{t("unknown.","bilinmeyene.","Unbekannte.")}</span></h1><p>{t("Find documented acquisition sources, requirements and vendor prices. Browse every imported mount and keep your collection checklist.","Belgelenmiş edinme kaynaklarını, gereksinimleri ve satıcı fiyatlarını bul. Binek kataloğunu keşfet ve koleksiyonunu takip et.","Finde dokumentierte Bezugsquellen, Anforderungen und Händlerpreise. Durchsuche den Reittierkatalog und verfolge deine Sammlung.")}</p></div><div className="page-hero-art ep-mount-art" aria-hidden="true"><GriffinMark size={98}/></div></section>
  <section className="ep-mount-list" aria-label={t('Mount catalog','Binek kataloğu','Reittierkatalog')}>
   <div className="ep-explorer-toolbar"><label className="ep-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t("Search mounts, places or sellers…","Binek, yer veya satıcı ara…","Reittiere, Orte oder Händler suchen…")} aria-label={t("Search mounts","Binek ara","Reittiere suchen")}/></label><div className="ep-explorer-status" role="group" aria-label={t("Collection filter","Koleksiyon filtresi","Sammlungsfilter")}>{([['all',t("All","Tümü","Alle"),mounts.length],['missing',t("Missing","Eksik","Fehlend"),mounts.length-owned],['owned',t("Collected","Edinilenler","Gesammelt"),owned],['wishlist',t("Wishlist","İstek listesi","Wunschliste"),wished]] as [Status,string,number][]).map(([id,label,count])=><button type="button" key={id} aria-pressed={status===id} onClick={()=>setStatus(id)}>{label} <span>{count}</span></button>)}</div></div>
   {shown.length?<RecordCards>{shown.map(m=>{const summary=collectionSummary('mount',m),wish=has('wishlist',m.id),have=has('owned',m.id);return <RecordCard key={m.id} icon={<MountImage mount={m}/>} name={m.name} meta={[recordText(summary.method??undefined,t),summary.location]} onSelect={()=>setDetail(m)} action={<span className="ep-mount-actions"><button type="button" aria-pressed={wish} title={t("Wishlist","İstek listesi","Wunschliste")} aria-label={t(`Wishlist: ${m.name}`,`İstek listesi: ${m.name}`,`Wunschliste: ${m.name}`)} onClick={()=>toggle('wishlist',m.id)}><Heart size={18} fill={wish?'currentColor':'none'}/></button><button type="button" aria-pressed={have} title={t("Collected","Edinildi","Gesammelt")} aria-label={t(`Collected: ${m.name}`,`Edinildi: ${m.name}`,`Gesammelt: ${m.name}`)} onClick={()=>toggle('owned',m.id)}><Check size={18}/></button></span>}/>})}</RecordCards>:<p className="ep-mount-none">{t("No mounts match these filters.","Bu filtrelere uygun binek yok.","Keine Reittiere entsprechen diesen Filtern.")}</p>}
   {missing>0&&<button type="button" className="btn btn-outline ep-mount-more" onClick={()=>void refreshCatalog()} disabled={refreshing}>{refreshing?t("Loading…","Yükleniyor…","Wird geladen…"):t(`Load ${missing} more mounts`,`${missing} binek daha yükle`,`${missing} weitere Reittiere laden`)}</button>}
   {catalogMessage&&<p className="subtle" role="status">{uiMessage(catalogMessage,t)}</p>}
   <p className="ep-live-disclaimer">{t("Your collection is saved in this browser and is not linked to Battle.net.","Koleksiyonun bu tarayıcıda saklanır, Battle.net’e bağlı değildir.","Deine Sammlung wird in diesem Browser gespeichert und ist nicht mit Battle.net verbunden.")}</p>
  </section>
  {detail&&<div className="ep-explorer-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setDetail(null)}}><div ref={detailDialog} className="ep-explorer-dialog" role="dialog" aria-modal="true" aria-label={detail.name}><div className="ep-explorer-dialog__header"><span>{t('Mount','Binek','Reittier')}</span><button onClick={()=>setDetail(null)} aria-label={t("Close details","Detayları kapat","Details schließen")}>×</button></div><div className="ep-explorer-dialog__content"><div className="ep-explorer-detail-hero"><MountImage mount={detail}/><div><h2>{detail.name}</h2><p>{detail.description}</p></div></div><CollectionAcquisition key={`mount:${detail.id}`} kind="mount" entity={detail}/><div className="ep-explorer-card__actions"><button aria-pressed={has('wishlist',detail.id)} onClick={()=>toggle('wishlist',detail.id)}><Heart size={17}/> {has('wishlist',detail.id)?t("Remove wishlist","İstek listesinden çıkar","Von Wunschliste entfernen"):t("Add to wishlist","İstek listesine ekle","Zur Wunschliste hinzufügen")}</button><button aria-pressed={has('owned',detail.id)} onClick={()=>toggle('owned',detail.id)}><Check size={17}/> {has('owned',detail.id)?t("Collected","Edinilenler","Gesammelt"):t("Mark collected","Edinildi olarak işaretle","Als gesammelt markieren")}</button></div></div></div></div>}
 </main>
}
