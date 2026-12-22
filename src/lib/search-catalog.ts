import {liveRecipeData} from '../data/recipes-imported';
import mountReference from '../data/mount-acquisition-reference.json';
import {mountData} from '../data/mounts-imported';
import {classGuides,classPath} from './class-path.mjs';
import type {SearchDestination} from './site-search';
type Result=SearchDestination & {meta:string};
function makeIndex():Result[]{
 const professions=new Map(liveRecipeData.professions.map(p=>[p.id,p.name]));
 return [
  ...Object.entries(classGuides).flatMap(([id,c],n)=>[undefined,...c.specs].map((s,i)=>({kind:'page' as const,page:'class-journal' as const,id:100+n*10+i,name:s?`${s.name} ${c.name}`:c.name,query:'',href:classPath(id,s?.key),meta:s?`${s.role} · Rotation · Stat priority · Stat öncelikleri · Attribute`:'Guides · Rehberler · Talents'}))),
  {kind:'page' as const,page:'mounts' as const,id:269671,name:mountReference.name,query:mountReference.name,meta:'Mount acquisition guide · requirements / vendor / price'},
  ...Array.from(new Map(liveRecipeData.recipes.flatMap(r=>r.reagents.map(m=>[m.itemId,{kind:'material' as const,page:'professions' as const,id:m.itemId,name:m.name,query:m.name,professionId:r.professionId,meta:'Material · recipes that use it'}] as const))).values()),
  ...liveRecipeData.professions.map(p=>({kind:'profession' as const,page:'professions' as const,id:p.id,name:p.name,query:p.name,professionId:p.id,meta:'Profession'})),
  ...liveRecipeData.recipes.map(r=>({kind:'recipe' as const,page:'professions' as const,id:r.id,name:r.name,query:r.name,professionId:r.professionId,meta:`Recipe · ${professions.get(r.professionId)||'Profession'}`})),
  ...mountData.mounts.map(m=>({kind:'mount' as const,page:'mounts' as const,id:m.id,name:m.name,query:m.name,meta:'Mount'}))
 ];
}
export const catalog=makeIndex();
