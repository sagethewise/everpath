import {useEffect,useState} from 'react';
import type {LiveRecipe} from '../data/recipes-imported';
import acquisition from '../data/recipe-acquisition.json';
export type Thresholds={orange:number|null;yellow:number|null;green:number|null;grey:number|null;orangeSource:string|null};
type RecordSkill={id:number;name:string;required:number|null;skill:Thresholds;speculation:boolean};
export type SkillRecord={required:number|null;thresholds:Thresholds|null;source:string};
export const slugFor=(name:string)=>name.toLowerCase().replace(/ /g,'-');
export function useProfessionSkills(name:string){
 const [state,setState]=useState<{name:string;records:RecordSkill[];status:string}>({name:'',records:[],status:'loading'});
 useEffect(()=>{const controller=new AbortController();let stopped=false;setState({name,records:[],status:'loading'});if(!['alchemy','blacksmithing','enchanting','engineering','leatherworking','tailoring','herbalism','mining','skinning','cooking','first-aid','fishing'].includes(slugFor(name))){setState({name,records:[],status:'unavailable'});return}
 void(async()=>{let offset:number|null=0;const records:RecordSkill[]=[];try{while(offset!==null&&!stopped){const r=await fetch('/__everpath/profession-skills',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug:slugFor(name),offset}),signal:controller.signal});if(!r.ok)throw Error('Unavailable');const j=await r.json() as {records:RecordSkill[];nextOffset:number|null};records.push(...j.records);if(!stopped)setState({name,records:[...records],status:j.nextOffset===null?'ready':'loading'});offset=j.nextOffset}}catch{if(!stopped)setState({name,records:[...records],status:'partial'})}})();return()=>{stopped=true;controller.abort()}},[name]);
 return {records:state.name===name?state.records:[],status:state.name===name?state.status:'loading'};
}
export function recipeSkill(r:LiveRecipe,records:RecordSkill[]):SkillRecord{
 const match=records.find(x=>x.id===r.id&&x.name.trim().toLowerCase()===r.name.trim().toLowerCase()&&!x.speculation);
 const local=acquisition.records.filter(x=>x.recipeId===r.id&&Number.isSafeInteger(x.skill));const reference=local.length&&local.every(x=>x.skill===local[0].skill)?local[0].skill:null;
 if(r.skillRequirement!==null&&match?.required!=null&&match.required!==r.skillRequirement)return {required:null,thresholds:null,source:'conflict'};
 const explicit=r.skillRequirement??match?.required??reference;
 // Orange can describe a skill-up threshold, not necessarily the learning requirement.
 return {required:explicit,thresholds:match&&match.skill.orangeSource!=='classic'?match.skill:null,source:r.skillRequirement!==null?'Blizzard':match?.required!=null?'ForeverDB.net':reference!==null?'Community recipe reference':'unknown'};
}
export function skillColor(info:SkillRecord,skill:number):'orange'|'yellow'|'green'|'grey'|'locked'|'unknown'{
 if(info.required===null)return 'unknown';if(skill<info.required)return 'locked';const v=info.thresholds;if(!v||v.orange===null||v.yellow===null||v.green===null||v.grey===null||!(v.orange<=v.yellow&&v.yellow<=v.green&&v.green<=v.grey)||skill<v.orange)return 'unknown';return skill>=v.grey?'grey':skill>=v.green?'green':skill>=v.yellow?'yellow':'orange';
}
