import {wingTactics,type LocalText} from '../data/dungeon-tactics';
import {useTranslation} from '../lib/language';
import './GuidePriority.css';
/** Which trash enemy dies first in a wing, and why. Nothing is shown where no order is written yet. */
export function TrashPriority({slug}:{slug:string|null|undefined}){
 const t=useTranslation(),local=(v:LocalText)=>t(v[1],v[0],v[2]),w=wingTactics(slug);
 if(!w)return null;
 const kind={healer:t('Healer','Healer','Heiler'),caster:t('Caster','Caster','Zauberer'),melee:t('Melee','Melee','Nahkämpfer')};
 return <section className="ep-priority"><h3>{t('Trash: who to kill first','Trash: önce kimi öldür','Trash: wen zuerst töten')}</h3>
  <p className="ep-priority__note">{t('Targets marked “Tested” were played by Dungeon Diaries in Forever. The rest comes from written sources and may differ in play.','“Denendi” yazan hedefleri Dungeon Diaries Forever’da oynadı. Diğerleri yazılı kaynaklardan derlendi, oyunda farklı olabilir.','Mit „Erprobt“ markierte Ziele hat Dungeon Diaries in Forever gespielt. Der Rest stammt aus schriftlichen Quellen und kann im Spiel abweichen.')}</p>
  <p>{local(w.pull)}</p>
  <ol>{w.trash.map(x=><li key={x.name}><div><p className="ep-priority__name"><strong>{x.name}</strong><span>{kind[x.kind]}</span>{x.tested&&<span className="is-tested">{t('Tested','Denendi','Erprobt')}</span>}</p><p>{local(x.tip)}</p></div></li>)}</ol>
 </section>;
}
