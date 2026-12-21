import {useState} from 'react';
import {useAtlasLookup} from '../lib/use-atlas-lookup';
import {useTranslation} from '../lib/language';
import {ArrowDown,ArrowUp,Minus,Plus,RefreshCw} from 'lucide-react';
import './ClassChanges.css';
type Change={field:string;rank:string|null;before:string|null;after:string|null;dataOnly:boolean};
type Row={id:number;name:string;direction:string;type:string|null;date:string|null;build:string|null;about:string|null;dataOnly:boolean;changes:Change[];moreChanges:number};
type Result={data:Row[];total:number|null};
const categories=['all','buff','nerf','changed','new','removed','quiet'] as const;
export function ClassChanges({className,journal}:{className:string;journal:boolean}){
 const t=useTranslation(),[category,setCategory]=useState<string>('all'),[limit,setLimit]=useState(18),[offset,setOffset]=useState(0);
 const result=useAtlasLookup<Result>('workshop-class',{kind:'changes',className,limit:100,offset});
 const rows=Array.isArray(result.data?.data)?result.data.data.filter(r=>r&&typeof r.name==='string'&&Array.isArray(r.changes)):[];
 const labels:Record<string,string>={all:t('All','Tümü','Alle'),buff:t('Buff','Güçlendirme','Buff'),nerf:t('Nerf','Zayıflatma','Nerf'),changed:t('Changed','Değişiklik','Geändert'),new:t('New','Yeni','Neu'),removed:t('Removed','Kaldırıldı','Entfernt'),quiet:t('Data change','Veri değişikliği','Datenänderung')};
 const filtered=rows.filter(r=>category==='all'||r.direction===category);
 const field=(s:string)=>(({Tooltip:t('Tooltip','Yetenek açıklaması','Beschreibung'),Cooldown:t('Cooldown','Bekleme süresi','Abklingzeit'),Damage:t('Damage','Hasar','Schaden'),Cost:t('Cost','Maliyet','Kosten'),Range:t('Range','Menzil','Reichweite'),Duration:t('Duration','Süre','Dauer'), 'Cast Time':t('Cast time','Kullanım süresi','Zauberzeit')} as Record<string,string>)[s]??s);
 return <section className="cw-changes"><h2>{t('Class changes','Sınıf değişiklikleri','Klassenänderungen')}</h2>
 {result.loading&&<p role="status">{t('Loading class changes…','Sınıf değişiklikleri yükleniyor…','Klassenänderungen werden geladen…')}</p>}
 {result.error&&<p role="alert">{t('Change archive unavailable.','Değişiklik arşivine erişilemiyor.','Änderungsarchiv nicht verfügbar.')} <button type="button" onClick={result.retry}>{t('Retry','Tekrar dene','Erneut versuchen')}</button></p>}
 {!!rows.length&&<div className="cw-subtabs">{categories.map(c=><button key={c} aria-pressed={category===c} type="button" onClick={()=>{setCategory(c);setLimit(18)}}>{labels[c]} · {c==='all'?rows.length:rows.filter(r=>r.direction===c).length}</button>)}</div>}
 {!result.loading&&!result.error&&!filtered.length&&<p>{t('No matching archived changes.','Eşleşen değişiklik kaydı yok.','Keine passenden Änderungen im Archiv.')}</p>}
 <div className="cw-change-list">{filtered.slice(0,limit).map((r,i)=>{const Icon=r.direction==='buff'?ArrowUp:r.direction==='nerf'?ArrowDown:r.direction==='new'?Plus:r.direction==='removed'?Minus:RefreshCw;return <article className="cw-change-card" key={r.id+':'+r.build+':'+i}><header><Icon size={18} className={'cw-direction '+r.direction}/><div><a href={'#/spells/'+r.id+'?class='+className+(journal?'&from=class-journal':'')}><strong>{r.name}</strong></a><small>{[r.date,r.build].filter(Boolean).join(' · ')}</small></div><span className={'cw-change-badge '+r.direction}>{labels[r.direction]??labels.changed}</span></header>
 {r.about&&<small>{r.about}</small>}
 {r.changes.map((c,j)=><div key={j} className="cw-change-values"><strong>{field(c.field)}{c.rank?' · '+c.rank:''}</strong><div><p><small>{t('Before','Önce','Vorher')}</small>{c.before??'—'}</p><p><small>{t('After','Sonra','Nachher')}</small>{c.after??'—'}</p></div>{c.dataOnly&&<small>{t('Data-only change','Yalnızca veri değişikliği','Reine Datenänderung')}</small>}</div>)}
 {!r.changes.length&&<p>{t('No detailed values recorded.','Ayrıntılı değer kaydedilmemiş.','Keine Detailwerte erfasst.')}</p>}{r.moreChanges>0&&<small>{t('Additional changes recorded:','Ek değişiklik kaydı:','Weitere erfasste Änderungen:')} {r.moreChanges}</small>}{r.dataOnly&&<small>{t('Data-only change; in-game effect not established.','Yalnızca veri değişikliği; oyun içi etkisi doğrulanmamış.','Reine Datenänderung; Auswirkung im Spiel nicht bestätigt.')}</small>}</article>})}</div>
 {filtered.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+18)}>{t('Load more','Daha fazla göster','Mehr anzeigen')}</button>}
 {offset>0&&<button type="button" onClick={()=>{setOffset(n=>Math.max(0,n-100));setLimit(18)}}>{t('Previous page','Önceki sayfa','Vorherige Seite')}</button>}{(result.data?.total??0)>offset+100&&<button type="button" onClick={()=>{setOffset(n=>n+100);setLimit(18)}}>{t('Next page','Sonraki sayfa','Nächste Seite')}</button>}
 </section>;
}
