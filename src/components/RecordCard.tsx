import type {ReactNode} from 'react';
import '../record-cards.css';
/** One clickable card for any archive record. `onSelect` opens it in place; with neither it is a plain, quieter card. */
export function RecordCard({href,icon,name,meta,level,tags=[],pending,action,onOpen,onSelect}:{href?:string;icon?:ReactNode;name:string;meta?:(string|null|undefined|false)[];level?:string|null;tags?:(string|null|undefined|false)[];pending?:string;action?:ReactNode;onOpen?:()=>void;onSelect?:()=>void}){
 const details=(meta??[]).filter(Boolean).join(' · '),labels=tags.filter(Boolean);
 return <li className={'ep-record-card'+(href||onSelect?'':' is-pending')}>
  {icon&&<span className="ep-record-card__icon" aria-hidden="true">{icon}</span>}
  <div className="ep-record-card__body">
   {href?<a className="ep-record-card__link" href={href} onClick={onOpen}>{name}</a>:onSelect?<button type="button" className="ep-record-card__link" onClick={onSelect}>{name}</button>:<strong>{name}</strong>}
   {details&&<small>{details}</small>}
   {(level||labels.length>0||pending)&&<span className="ep-record-card__tags">{level&&<b>{level}</b>}{labels.map(v=><span key={String(v)}>{v}</span>)}{pending&&<span>{pending}</span>}</span>}
  </div>
  {action}
 </li>;
}
export function RecordCards({children}:{children:ReactNode}){return <ul className="ep-record-cards">{children}</ul>}
