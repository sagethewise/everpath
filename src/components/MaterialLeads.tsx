import {lazy,Suspense,useState} from 'react';
import {useTranslation} from '../lib/language';
const MaterialLeadResults=lazy(()=>import('./MaterialLeadResults').then(m=>({default:m.MaterialLeadResults})));
import {MapPin} from 'lucide-react';
export function MaterialLeads({id,name}:{id:number;name:string}){
 const t=useTranslation();const [open,setOpen]=useState(false);
 return <div className="ep-journey-material"><button type="button" className="ep-find-inline" onClick={()=>setOpen(!open)} aria-expanded={open}><MapPin size={14}/>{name} · {t('Where to find','Nereden bulunur','Bezugsorte')}</button>{open&&<Suspense fallback={<p role="status">{t('Loading material sources…','Malzeme kaynakları yükleniyor…','Materialquellen werden geladen…')}</p>}><MaterialLeadResults id={id}/></Suspense>}</div>
}
