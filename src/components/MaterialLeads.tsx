import {useEffect,useState} from 'react';
import {useTranslation} from '../lib/language';
import {materialLeads} from '../lib/material-leads';
import {localAtlasZones} from '../data/atlas';
import {MapPin} from 'lucide-react';
type Source={kind:'vendor'|'gathering'|'addon';name:string;zone:string;evidence:string;profession:string|null;sourceId:number|null};
type Result={item:{id:number;name:string;quality:string|null}|null;sources:Source[]};
export function MaterialLeads({id,name,label,showCatalogue=true}:{id:number;name?:string;label?:string;showCatalogue?:boolean}){
 const t=useTranslation();const [open,setOpen]=useState(false);const [result,setResult]=useState<Result|null>(null);const [error,setError]=useState(false);
 useEffect(()=>{setResult(null);setError(false);if(!open)return;const controller=new AbortController();let cancelled=false;
 fetch('/__everpath/recipe-item-sources',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,name:name||null}),signal:controller.signal}).then(async r=>{if(!r.ok)throw Error('Archive unavailable');return r.json() as Promise<Result>}).then(r=>{if(!cancelled)setResult(r)}).catch(()=>{if(!cancelled)setError(true)});
 return()=>{cancelled=true;controller.abort()};
 },[open,id,name]);
 const local=open&&result?.item&&!result.sources.length?materialLeads(id):[];
 const title=label||name||'#'+id;
 const evidence=(s:Source)=>s.evidence==='vendor_listing'?t('Saved vendor listing · stock not confirmed','Kayıtlı satıcı listesi · stok doğrulanmadı','Gespeichertes Händlerangebot · Bestand nicht bestätigt'):s.evidence==='loot_window_context'?t('Addon loot-window context · acquisition not verified','Addon loot penceresi · edinme doğrulanmadı','Addon-Beutefenster · Erwerb nicht bestätigt'):s.evidence==='catch_observation'?t('Provider catch observation','Kaynakta balık tutma gözlemi','Fangbeobachtung der Quelle'):t('Gathering reference · not a verified spawn','Toplama referansı · doğrulanmış spawn değil','Sammelreferenz · kein bestätigter Spawn');
 return <div className="ep-journey-material"><button type="button" className="ep-find-inline" onClick={()=>setOpen(!open)} aria-expanded={open}><MapPin size={14}/>{title} · {t('Where to find','Nereden bulunur','Bezugsorte')}</button>{open&&<div className="ep-journey-leads">
 {error?<p>{t('Saved item archive unavailable.','Kayıtlı eşya arşivine erişilemedi.','Gespeichertes Gegenstandsarchiv nicht verfügbar.')}</p>:!result?<p>{t('Reading item archive…','Eşya arşivi okunuyor…','Gegenstandsarchiv wird geladen…')}</p>:!result.item?<p>{t('No exact saved item match.','Arşivde kesin eşya eşleşmesi yok.','Keine exakte Übereinstimmung im Archiv.')}</p>:<><strong>{result.item.name} · #{id}{result.item.quality?' · '+result.item.quality:''}</strong>{showCatalogue&&<a href={'#/items/'+id}>{t('Item catalogue','Eşya kataloğu','Gegenstandskatalog')} ↗</a>}
 {(['vendor','gathering','addon'] as const).map(kind=>{const rows=result.sources.filter(s=>s.kind===kind);return rows.length?<details key={kind} open={kind!=='addon'}><summary>{kind==='vendor'?t('Vendors','Satıcılar','Händler'):kind==='gathering'?t('Gathering','Toplama','Sammeln'):t('Addon observations','Addon gözlemleri','Addon-Beobachtungen')} ({rows.length})</summary>{rows.map((s,i)=>{const zone=localAtlasZones.find(z=>z.name.toLowerCase()===s.zone.toLowerCase());const href=zone&&s.kind!=='addon'?'#/atlas?'+new URLSearchParams(s.kind==='vendor'?{mode:'npcs',zone:zone.name,q:s.name}:{mode:'gathering',zone:zone.name,profession:s.profession||''}):null;return <div key={i}><strong>{s.zone} · {s.name}</strong><small>{evidence(s)}</small>{href&&<a href={href}>{t('Open zone in Atlas','Atlas’ta bölgeyi aç','Zone im Atlas öffnen')} ↗</a>}</div>})}</details>:null})}
 {!result.sources.length&&!local.length&&<p>{t('No saved vendor or gathering sources.','Kayıtlı satıcı veya toplama kaynağı yok.','Keine gespeicherten Händler- oder Sammelquellen.')}</p>}
 {local.slice(0,12).map((l,i)=><div key={i}><strong>{l.zone} · {l.name}</strong><small>{l.profession}{l.skill!==null?' · Skill '+l.skill:''} · {t('Local reference, not verified spawn','Yerel referans, doğrulanmış spawn değil','Lokale Referenz, kein bestätigter Spawn')}</small><a href={'#/atlas?mode=gathering&profession='+l.profession+'&zone='+encodeURIComponent(l.zone)}>{t('Open Atlas','Atlası aç','Atlas öffnen')} ↗</a> · <a href={l.source} target="_blank" rel="noreferrer">{t('Source','Kaynak','Quelle')}</a></div>)}</>}
 <a href={'https://foreverdb.net/item/'+id} target="_blank" rel="noreferrer">ForeverDB.net ↗</a></div>}</div>
}
