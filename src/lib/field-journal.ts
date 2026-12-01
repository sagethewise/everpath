import {useState} from 'react';
import {JOURNAL_KEY,validateJournal,mergeJournal,type JournalEntry} from './atlas-model.mjs';
export type {JournalEntry};
export function useFieldJournal(){
 const [problem,setProblem]=useState('');
 const [entries,setEntries]=useState<JournalEntry[]>(()=>{try{return validateJournal(JSON.parse(localStorage.getItem(JOURNAL_KEY)||'{"format":"everpath-field-journal","version":1,"entries":[]}'))}catch{return []}});
 function commit(next:JournalEntry[]){
  try{localStorage.setItem(JOURNAL_KEY,JSON.stringify({format:'everpath-field-journal',version:1,entries:next}));setEntries(next);setProblem('');return true}
  catch{setProblem('Your browser could not save the journal. Export your notes before leaving this page.');return false}
 }
 return {entries,problem,
  save:(entry:Omit<JournalEntry,'note'|'status'>)=>{
   if(entries.some(e=>e.id===entry.id))return true;
   if(entries.length>=500){setProblem('Your journal holds 500 entries. Export or remove an entry before adding more.');return false}
   return commit([...entries,{...entry,note:'',status:'planned'}]);
  },
  update:(id:string,patch:Partial<Pick<JournalEntry,'note'|'status'>>)=>commit(entries.map(e=>e.id===id?{...e,...patch}:e)),
  remove:(id:string)=>commit(entries.filter(e=>e.id!==id)),
  importEntries:(raw:unknown)=>commit(mergeJournal(entries,validateJournal(raw)))
 };
}
