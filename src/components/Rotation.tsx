import {rotations,type LocalText} from '../data/rotation';
import {useTranslation} from '../lib/language';
import './GuidePriority.css';
/** The order to press abilities in; an ability with a known spell record links to its page. */
export function Rotation({guide,hrefOf,levelOf,isTalent}:{guide:string;hrefOf:(spell:string)=>string|undefined;levelOf?:(spell:string)=>number|undefined;isTalent?:(spell:string)=>boolean}){
 const t=useTranslation(),local=(v:LocalText)=>t(v[1],v[0],v[2]),g=rotations[guide];
 if(!g)return null;
 return <section className="ep-priority"><p>{local(g.summary)}</p>
  {g.lists.map(list=><div className="ep-priority__list" key={list.title[1]}><h3>{local(list.title)}</h3><ol className="is-sequence">{list.steps.map((x,i)=>{const href=x.spell&&hrefOf(x.spell),title=local(x.title),level=x.level??(x.spell?levelOf?.(x.spell):undefined);return <li key={i}><div><p className="ep-priority__name"><strong>{href?<a href={href}>{title}</a>:title}</strong>{level!==undefined?<span>{t('Level','Seviye','Stufe')} {level}</span>:x.spell&&isTalent?.(x.spell)&&<span>Talent</span>}</p><p>{local(x.when)}</p></div></li>})}</ol></div>)}
  {g.tips.map(x=><p key={x[1]}>{local(x)}</p>)}
  <p className="ep-priority__note">{local(g.caveat)}</p>
 </section>;
}
