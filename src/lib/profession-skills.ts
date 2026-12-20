import {readCatalogue,type RecipeRow} from './catalogue';
import {useEffect,useState} from 'react';
import type {LiveRecipe} from '../data/recipes-imported';
import {liveRecipeData} from '../data/recipes-imported';
import trainers from '../data/eg-link-trainers.json';
import acquisition from '../data/recipe-acquisition.json';
export type Thresholds={orange:number|null;yellow:number|null;green:number|null;grey:number|null;orangeSource:string|null};
type RecordSkill={id:number;name:string;required:number|null;skill:Thresholds;speculation:boolean;skillSource:string;addonObservations:number;trainerObservations:number};
export type SkillRecord={required:number|null;thresholds:Thresholds|null;source:string};
export const slugFor=(name:string)=>name.toLowerCase().replace(/ /g,'-');
export function useProfessionSkills(name:string){
 const [state,setState]=useState<{name:string;records:RecordSkill[];status:string}>({name:'',records:[],status:'loading'});
 useEffect(()=>{const controller=new AbortController();let stopped=false;setState({name,records:[],status:'loading'});if(!['alchemy','blacksmithing','enchanting','engineering','leatherworking','tailoring','herbalism','mining','skinning','cooking','first-aid','fishing','lockpicking'].includes(slugFor(name))){setState({name,records:[],status:'unavailable'});return}
 void(async()=>{let after=0;const records:RecordSkill[]=[];try{while(!stopped){const j=await readCatalogue<RecipeRow>('profession-recipe-catalogue',{profession:slugFor(name),after,limit:100},controller.signal);for(const row of j.rows){const raw=row.skill_thresholds as Partial<Thresholds>|null;const valid=(x:unknown)=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0?x:null;records.push({id:row.recipe_id,name:row.recipe_name,required:valid(row.learn_at_skill),skill:{orange:valid(raw?.orange),yellow:valid(raw?.yellow),green:valid(raw?.green),grey:valid(raw?.grey),orangeSource:typeof raw?.orangeSource==='string'?raw.orangeSource:null},speculation:false,skillSource:row.skill_source,addonObservations:row.addon_observations??0,trainerObservations:row.trainer_observations??0})}const done=j.rows.length<100||j.nextAfter===null||j.nextAfter<=after;if(!stopped)setState({name,records:[...records],status:done?'ready':'loading'});if(done)break;after=j.nextAfter!}}catch{if(!stopped)setState({name,records:[...records],status:'partial'})}})();return()=>{stopped=true;controller.abort()}},[name]);
 return {records:state.name===name?state.records:[],status:state.name===name?state.status:'loading'};
}
const normalized=(s:string)=>s.trim().toLowerCase();
const trainerByName=new Map<string,{id:number;skill:number}[]>();
for(const trainer of trainers.records)for(const l of trainer.lessons){if(typeof l.skill!=='number'||!Number.isSafeInteger(l.skill)||l.skill<1)continue;const k=normalized(l.name);const rows=trainerByName.get(k)??[];rows.push({id:l.id,skill:l.skill});trainerByName.set(k,rows)}
const nameCount=new Map<string,number>();for(const r of liveRecipeData.recipes){const k=normalized(r.name);nameCount.set(k,(nameCount.get(k)??0)+1)}
function trainerRequirement(r:LiveRecipe){const k=normalized(r.name),rows=trainerByName.get(k)??[];const exact=rows.filter(x=>x.id===r.id);if(exact.length)return new Set(exact.map(x=>x.skill)).size===1?exact[0].skill:null;if(nameCount.get(k)!==1||new Set(rows.map(x=>x.id)).size!==1||new Set(rows.map(x=>x.skill)).size!==1)return null;return rows[0]?.skill??null}
export function recipeSkill(r:LiveRecipe,records:RecordSkill[]):SkillRecord{
 const candidates=records.filter(x=>normalized(x.name)===normalized(r.name)&&!x.speculation);const exact=candidates.filter(x=>x.id===r.id);const match=exact.length===1?exact[0]:candidates.length===1&&nameCount.get(normalized(r.name))===1?candidates[0]:undefined;const trainer=trainerRequirement(r);
 if(match?.skillSource==='conflict')return {required:null,thresholds:null,source:'conflict'};
 const local=acquisition.records.filter(x=>x.recipeId===r.id&&Number.isSafeInteger(x.skill));const reference=local.length&&local.every(x=>x.skill===local[0].skill)?local[0].skill:null;
 const values=[r.skillRequirement,match?.required,reference,trainer].filter((v):v is number=>typeof v==='number');if(new Set(values).size>1)return {required:null,thresholds:null,source:'conflict'};
 const explicit=values[0]??null;
 return {required:explicit,thresholds:match&&match.skill.orangeSource!=='classic'?match.skill:null,source:r.skillRequirement!==null?'Blizzard':match?.required!=null?(match.skillSource==='trainer_exact_id'?'Efficient Games · CC BY 4.0 (saved trainer record)':'ForeverDB.net · '+(match.id===r.id?'ID match':'name match')):reference!==null?'Community recipe reference':trainer!==null?'Efficient Games · unique name match (CC BY 4.0)':'unknown'};
}
export function skillColor(info:SkillRecord,skill:number):'orange'|'yellow'|'green'|'grey'|'locked'|'unknown'{
 if(info.required===null)return 'unknown';if(skill<info.required)return 'locked';const v=info.thresholds;if(!v||v.orange===null||v.yellow===null||v.green===null||v.grey===null||!(v.orange<=v.yellow&&v.yellow<=v.green&&v.green<=v.grey)||skill<v.orange)return 'unknown';return skill>=v.grey?'grey':skill>=v.green?'green':skill>=v.yellow?'yellow':'orange';
}
