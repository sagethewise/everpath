import {useEffect,useState} from 'react';
import type {RecipeQuestRow} from './recipe-quest-references.mjs';

const professions=new Set(['alchemy','blacksmithing','cooking','enchanting','engineering','first-aid','fishing','herbalism','leatherworking','mining','skinning','tailoring','lockpicking']);
const empty:RecipeQuestRow[]=[];
export function useProfessionQuestArchive(slug:string|null,enabled=true){
 const [data,setData]=useState<{slug:string;rows:RecipeQuestRow[];total:number}|null>(null);
 useEffect(()=>{if(!enabled||!slug||!professions.has(slug))return;const ac=new AbortController();
  fetch('/__everpath/journey-quests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'profession',slug}),signal:ac.signal}).then(async r=>{if(!r.ok)throw Error();return r.json()}).then(r=>{
   if(ac.signal.aborted||r.source!=='supabase-archive'||r.kind!=='profession'||r.slug!==slug||r.valid!==true||!Array.isArray(r.rows))return;
   setData({slug,rows:r.rows,total:r.total});
  }).catch(()=>{});return()=>ac.abort();
 },[slug,enabled]);
 return data&&data.slug===slug?data:{rows:empty,total:0};
}
