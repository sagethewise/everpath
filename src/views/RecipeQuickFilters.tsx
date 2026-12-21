import {useEffect,useId,useState} from 'react';
import {ChevronDown,Search,SlidersHorizontal,X} from 'lucide-react';
import {useTranslation} from '../lib/language';
import './recipe-quick-filters.css';

export type RecipeFilter='all'|'available'|'locked'|'unknown';
export type RecipeSort='skill'|'name';
type Props={
 professions:readonly {id:number;name:string}[];professionId:number;onProfessionChange:(id:number)=>void;
 query:string;onQueryChange:(value:string)=>void;currentSkill:number;skillReady:boolean;onSkillChange:(value:number)=>void;
 filter:RecipeFilter;onFilterChange:(value:RecipeFilter)=>void;minRequired:number|null;onMinChange:(value:number|null)=>void;
 maxRequired:number|null;onMaxChange:(value:number|null)=>void;sort:RecipeSort;onSortChange:(value:RecipeSort)=>void;
 onReset:()=>void;
};
function SkillField({value,ready,onChange}:{value:number;ready:boolean;onChange:(n:number)=>void}){
 const t=useTranslation(),[draft,setDraft]=useState(String(value)),[editing,setEditing]=useState(false);
 useEffect(()=>{if(!editing)setDraft(String(value))},[value,editing]);
 return <label className="ep-rq-field"><span>{t('Current skill','Mevcut beceri','Aktuelle Fertigkeit')}</span>
  <input className="ep-rq-control ep-rq-skill" type="number" min={1} max={999} step={1} inputMode="numeric" disabled={!ready}
   value={editing?draft:value} onFocus={()=>{setDraft(String(value));setEditing(true)}}
   onChange={e=>{const raw=e.target.value;setDraft(raw);const n=Number(raw);if(raw!==''&&Number.isInteger(n)&&n>=1&&n<=999)onChange(n)}}
   onBlur={()=>{setEditing(false);setDraft(String(value))}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();if(e.key==='Escape')e.currentTarget.blur()}}/>
 </label>;
}
export function RecipeQuickFilters(p:Props){
 const t=useTranslation(),[advanced,setAdvanced]=useState(false),advancedId=useId(),searchId=useId();
 const options:readonly [RecipeFilter,string][]=[['all',t('All recipes','Tüm tarifler','Alle Rezepte')],['available',t('Skill met','Becerime uygun','Fertigkeit ausreichend')],['locked',t('Higher skill','Daha yüksek beceri','Höhere Fertigkeit')],['unknown',t('Unknown skill','Beceri bilinmiyor','Fertigkeit unbekannt')]];
 const advancedCount=Number(p.minRequired!==null||p.maxRequired!==null)+Number(p.sort!=='skill');
 const changed=Boolean(p.query||p.filter!=='all'||advancedCount);
 const invalidRange=p.minRequired!==null&&p.maxRequired!==null&&p.minRequired>p.maxRequired;
 const rangeValue=(s:string)=>s===''?null:Math.max(1,Math.min(999,Math.round(Number(s)||1)));
 return <div className="ep-recipe-quick-filters">
  <div className="ep-rq-primary">
   <label className="ep-rq-field"><span>{t('Profession','Meslek','Beruf')}</span><span className="ep-rq-select-wrap"><select className="ep-rq-control" value={p.professionId} onChange={e=>p.onProfessionChange(Number(e.target.value))}>{p.professions.map(prof=><option key={prof.id} value={prof.id}>{prof.name}</option>)}</select><ChevronDown size={16} aria-hidden="true"/></span></label>
   <div className="ep-rq-field ep-rq-search-field"><label htmlFor={searchId}>{t('Search recipes','Tarif ara','Rezepte suchen')}</label><span className="ep-rq-search"><Search size={17} aria-hidden="true"/><input id={searchId} className="ep-rq-control" value={p.query} onChange={e=>p.onQueryChange(e.target.value)} placeholder={t('Recipe or material…','Tarif veya malzeme…','Rezept oder Material…')}/>{p.query&&<button className="ep-rq-icon" type="button" aria-label={t('Clear search','Aramayı temizle','Suche löschen')} onClick={()=>p.onQueryChange('')}><X size={16}/></button>}</span></div>
   <SkillField key={p.professionId} value={p.currentSkill} ready={p.skillReady} onChange={p.onSkillChange}/>
  </div>
  <div className="ep-rq-secondary">
   <div className="ep-rq-segments" role="group" aria-label={t('Required skill filter','Gerekli beceri filtresi','Filter nach Fertigkeit')}>
    {options.map(([key,label])=><button key={key} type="button" aria-pressed={p.filter===key} onClick={()=>p.onFilterChange(key)}>{label}</button>)}
   </div>
   <div className="ep-rq-actions">
    <button type="button" className="ep-rq-advanced-toggle" aria-expanded={advanced} aria-controls={advancedId} onClick={()=>setAdvanced(x=>!x)}><SlidersHorizontal size={16} aria-hidden="true"/>{t('More filters','Diğer filtreler','Weitere Filter')}{advancedCount>0&&<span className="ep-rq-active-count">{advancedCount}</span>}<ChevronDown size={14} aria-hidden="true"/></button>
    {changed&&<button type="button" className="ep-rq-reset" onClick={p.onReset}>{t('Reset filters','Filtreleri sıfırla','Filter zurücksetzen')}</button>}
   </div>
  </div>
  <div id={advancedId} hidden={!advanced} className="ep-rq-advanced">
   <div className="ep-rq-range" role="group" aria-label={t('Required skill range','Gerekli beceri aralığı','Benötigter Fertigkeitsbereich')}>
    <label className="ep-rq-field"><span>{t('Min. required skill','Min. gerekli beceri','Min. erforderliche Fertigkeit')}</span><input className="ep-rq-control" type="number" min={1} max={999} placeholder="—" value={p.minRequired??''} aria-invalid={invalidRange||undefined} onChange={e=>p.onMinChange(rangeValue(e.target.value))}/></label>
    <label className="ep-rq-field"><span>{t('Max. required skill','Maks. gerekli beceri','Max. erforderliche Fertigkeit')}</span><input className="ep-rq-control" type="number" min={1} max={999} placeholder="—" value={p.maxRequired??''} aria-invalid={invalidRange||undefined} onChange={e=>p.onMaxChange(rangeValue(e.target.value))}/></label>
   </div>
   <label className="ep-rq-field ep-rq-sort"><span>{t('Sort by','Sırala','Sortieren nach')}</span><span className="ep-rq-select-wrap"><select className="ep-rq-control" value={p.sort} onChange={e=>p.onSortChange(e.target.value as RecipeSort)}><option value="skill">{t('Required skill','Gerekli beceri','Benötigte Fertigkeit')}</option><option value="name">{t('Recipe name','Tarif adı','Rezeptname')}</option></select><ChevronDown size={16} aria-hidden="true"/></span></label>
   {invalidRange&&<p className="ep-rq-range-error" role="status">{t('Minimum skill must not exceed maximum.','Minimum beceri maksimumdan büyük olamaz.','Die Mindestfertigkeit darf nicht höher als das Maximum sein.')}</p>}
  </div>
 </div>;
}
