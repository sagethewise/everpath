export type SpellRow={spell_id:number;name:string|null;detail_status:string;rank:string|null;school:string|null;icon:string|null;class_required_level:number|null;spell_required_level:number|null;relation_kinds:string[]|null;detail_build:string|null;addon_observations:number|null};
export type RecipeRow={recipe_id:number;recipe_name:string;profession:string;learn_at_skill:number|null;skill_thresholds:unknown;identity_status:string;addon_observations:number;spell_detail_status:string;skill_source:string;trainer_observations?:number};
export type CataloguePage<T>={source:string;rows:T[];nextAfter:number|null;attribution:string};
export async function readCatalogue<T>(route:'spell-catalogue'|'profession-recipe-catalogue'|'item-catalogue'|'quest-catalogue',body:Record<string,unknown>,signal?:AbortSignal):Promise<CataloguePage<T>>{
 const r=await fetch('/__everpath/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});
 if(!r.ok)throw Error('Catalogue unavailable');
 const page=await r.json() as CataloguePage<T>;
 if(page.source!=='supabase-archive'||!Array.isArray(page.rows)||page.nextAfter!==null&&!Number.isSafeInteger(page.nextAfter))throw Error('Invalid catalogue page');
 return page;
}
export async function readClassSpellDetails(className:string,signal?:AbortSignal):Promise<SpellRow[]>{
 const rows:SpellRow[]=[];let after=0;
 for(let i=0;i<10;i++){
  const page=await readCatalogue<SpellRow>('spell-catalogue',{class:className,after,limit:100},signal);
  rows.push(...page.rows);
  if(page.rows.length<100||page.nextAfter===null||page.nextAfter<=after)break;
  after=page.nextAfter;
 }
 return rows;
}
export function mergeClassSpellDetails<T extends {id:number;kind:'ability'|'talent';icon?:string;level?:number}>(records:T[],rows:SpellRow[]):T[]{
 const byId=new Map(rows.filter(row=>row.detail_status==='matched').map(r=>[r.spell_id,r]));
 return records.map(record=>{
  const row=byId.get(record.id);
  if(!row?.relation_kinds?.includes(record.kind))return record;
  const level=record.level??(record.kind==='ability'&&Number.isInteger(row.class_required_level)&&row.class_required_level!==null&&row.class_required_level>0?row.class_required_level:undefined);
  return {...record,level,icon:typeof row.icon==='string'&&row.icon.startsWith('https://foreverdb.net/icons/')?row.icon:record.icon};
 });
}
