import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useTranslation} from '../lib/language';
import {loadPreview,placeCard,previewTarget,type LinkPreviewData,type PreviewKind} from '../lib/link-preview';
import '../link-preview.css';
const ID='ep-link-preview',DELAY=250;
type Shown={link:HTMLAnchorElement;kind:PreviewKind;data:LinkPreviewData};
/** Short summary over every item, quest and spell link. Mounted once; links need nothing of their own. */
export function LinkPreview(){
 const [shown,setShown]=useState<Shown|null>(null),card=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  let link:HTMLAnchorElement|null=null,timer=0,latest=0,start=()=>{};
  const close=()=>{window.clearTimeout(timer);if(link){link=null;setShown(null)}};
  const open=(next:HTMLAnchorElement)=>{
   if(next===link)return;
   close();
   const target=previewTarget(next.href,location.origin);
   // The record's own page and the site's other pop-up cards already show these facts.
   if(!target||location.pathname==='/'+target.key||next.closest('[role=tooltip]'))return;
   link=next;
   start=()=>{const turn=++latest;window.clearTimeout(timer);timer=window.setTimeout(()=>{loadPreview(target.key).then(data=>{if(turn===latest&&link===next&&next.isConnected&&data)setShown({link:next,kind:target.kind,data})}).catch(()=>{})},DELAY)};
   start();
  };
  // Hidden while the page moves; it returns once scrolling stops if the link is still the one pointed at or focused.
  const scroll=()=>{if(link){setShown(null);start()}};
  const linkOf=(e:Event)=>e.target instanceof Element?e.target.closest<HTMLAnchorElement>('a[href]'):null;
  const over=(e:PointerEvent)=>{if(e.pointerType==='touch')return;const next=linkOf(e);if(next)open(next);else if(link!==document.activeElement)close()};
  const focus=(e:FocusEvent)=>{const next=linkOf(e);if(next?.matches(':focus-visible'))open(next);else close()};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')close()};
  document.addEventListener('pointerover',over);document.addEventListener('focusin',focus);document.addEventListener('focusout',close);
  document.addEventListener('keydown',key);document.addEventListener('click',close,true);document.documentElement.addEventListener('pointerleave',close);
  window.addEventListener('scroll',scroll,true);window.addEventListener('resize',close);
  return()=>{close();document.removeEventListener('pointerover',over);document.removeEventListener('focusin',focus);document.removeEventListener('focusout',close);
   document.removeEventListener('keydown',key);document.removeEventListener('click',close,true);document.documentElement.removeEventListener('pointerleave',close);
   window.removeEventListener('scroll',scroll,true);window.removeEventListener('resize',close)};
 },[]);
 useLayoutEffect(()=>{
  const el=card.current;if(!shown||!el)return;
  // On a record card the whole card is the link, so the summary must not cover its text.
  const around=shown.link.closest('.ep-record-card')??shown.link;
  const {left,top}=placeCard(around.getBoundingClientRect(),el.getBoundingClientRect(),{width:document.documentElement.clientWidth,height:window.innerHeight});
  el.style.left=left+'px';el.style.top=top+'px';el.style.visibility='visible';
  const before=shown.link.getAttribute('aria-describedby');
  shown.link.setAttribute('aria-describedby',before?before+' '+ID:ID);
  return()=>{if(before)shown.link.setAttribute('aria-describedby',before);else shown.link.removeAttribute('aria-describedby')};
 },[shown]);
 return shown&&createPortal(<div ref={card} key={shown.link.href} id={ID} role="tooltip" className="ep-link-preview"><PreviewCard kind={shown.kind} data={shown.data}/></div>,document.body);
}
function PreviewCard({kind,data:v}:{kind:PreviewKind;data:LinkPreviewData}){
 const t=useTranslation(),seconds=(ms:number)=>ms>=60000?`${+(ms/60000).toFixed(1)} ${t('min','dk','Min.')}`:`${+(ms/1000).toFixed(1)} ${t('sec','sn','Sek.')}`;
 const needs=v.requiredLevel?`${t('Requires level','Gereken seviye:','Benötigt Stufe')} ${v.requiredLevel}`:null;
 const meta=kind==='items'?[v.slot,v.type,v.itemLevel&&`${t('Item level','Eşya seviyesi','Gegenstandsstufe')} ${v.itemLevel}`]:kind==='quests'?[v.level&&`${t('Level','Seviye','Stufe')} ${v.level}`,v.zone,v.side]:[v.rank,v.school];
 const facts=kind==='spells'?[v.cost,v.castTimeMs?`${t('Cast','Kullanım','Zauberzeit')} ${seconds(v.castTimeMs)}`:null,v.range?`${v.range} ${t('yd range','yd menzil','yd Reichweite')}`:null,v.cooldownMs?`${t('Cooldown','Bekleme','Abklingzeit')} ${seconds(v.cooldownMs)}`:null]:[];
 const trigger=(name?:string)=>({use:t('Use','Kullanım','Benutzen'),equip:t('Equip','Kuşanınca','Anlegen'),'chance on hit':t('Chance on hit','Vuruşta şansla','Trefferchance')} as Record<string,string>)[name?.toLowerCase()??''];
 const line=(parts:unknown[])=>parts.filter(Boolean).join(' · ');
 return <>
  <div className="ep-link-preview__head">{v.icon&&<img src={v.icon} alt="" width={44} height={44} onError={e=>{e.currentTarget.hidden=true}}/>}<div><strong data-quality={v.quality?.toLowerCase()}>{v.name}</strong>{line(meta)&&<span>{line(meta)}</span>}</div></div>
  {v.damage&&<p>{v.damage.min}–{v.damage.max} {t('damage','hasar','Schaden')}{v.speed?` · ${t('Speed','Hız','Tempo')} ${v.speed}`:''}</p>}
  {v.armor&&<p>{v.armor} {t('armor','zırh','Rüstung')}</p>}
  {v.stats&&<ul>{v.stats.map((s,i)=><li key={i}>{s.value>0?'+':''}{s.value} {s.name}</li>)}</ul>}
  {v.effects?.map((e,i)=><p key={i} className="is-effect">{trigger(e.trigger)?trigger(e.trigger)+': ':''}{e.text}</p>)}
  {line(facts)&&<p>{line(facts)}</p>}
  {v.description&&<p className="is-effect">{v.description}</p>}
  {v.start&&<p><b>{t('Starts with','Başlatan','Beginnt bei')}</b> {line([v.start.name,v.start.zone])}</p>}
  {v.objectives&&<p><b>{t('Objectives','Hedefler','Ziele')}</b> {v.objectives.map(o=>o.name+(o.count?` ×${o.count}`:'')).join(', ')}</p>}
  {v.rewards&&<p><b>{t('Rewards','Ödüller','Belohnungen')}</b> {v.rewards.join(', ')}</p>}
  {line([needs,v.binding])&&<p className="is-soft">{line([needs,v.binding])}</p>}
  {v.unconfirmed&&<p className="is-soft">{t('Not confirmed in the game yet.','Oyunda henüz doğrulanmadı.','Im Spiel noch nicht bestätigt.')}</p>}
 </>;
}
