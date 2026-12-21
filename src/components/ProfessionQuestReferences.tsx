import {useState} from 'react';
import {ChevronRight,ScrollText} from 'lucide-react';
import {useTranslation} from '../lib/language';
import {standaloneProfessionQuests,type RecipeQuestRow} from '../lib/recipe-quest-references.mjs';

/** Candidate references without a documented recipe association. Never a character tracker. */
export function ProfessionQuestReferences({rows,total}:{rows:RecipeQuestRow[];total:number}){
 const t=useTranslation(),[limit,setLimit]=useState(8);
 const quests=standaloneProfessionQuests(rows);
 if(!quests.length)return null;
 return <section className="ep-profession-quest-references">
  <details><summary><ScrollText size={17}/><strong>{t('Other profession quest references','Diğer meslek görevi referansları','Weitere Berufsquest-Referenzen')}</strong><span>{quests.length}</span></summary>
   <p>{t('Reference quests; their profession requirements and availability must be checked in Forever.','Referans görevler; meslek gereksinimlerini ve erişilebilirliklerini Forever’da doğrula.','Referenzquests; Berufsanforderungen und Verfügbarkeit in Forever prüfen.')}</p>
   <ul>{quests.slice(0,limit).map(q=><li key={q.id}><a href={'#/quests/'+q.id}><strong>{q.name}</strong><ChevronRight size={15}/></a><small>{[q.faction,q.zone,q.requiredLevel!==null?t('Min. level','Min. seviye','Mindeststufe')+' '+q.requiredLevel:null,q.candidateSkill!==null?t('Reported skill','Bildirilen beceri','Gemeldete Fertigkeit')+' '+q.candidateSkill:null].filter(Boolean).join(' · ')}</small></li>)}</ul>
   {limit<quests.length&&<button type="button" onClick={()=>setLimit(n=>n+8)}>{t('Show more','Daha fazla','Mehr anzeigen')}</button>}
   {total>rows.length&&<small>{t('Partial archive results.','Kısmi arşiv sonuçları.','Unvollständige Archivergebnisse.')}</small>}
  </details>
 </section>;
}
