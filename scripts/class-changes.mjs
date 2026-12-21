const text=(v,max=4000)=>typeof v==='string'?v.trim().slice(0,max):typeof v==='number'&&Number.isFinite(v)?String(v):typeof v==='boolean'?String(v):null;
const directions=new Set(['buff','nerf','changed','new','removed','quiet']);
export function normalizeClassChanges(data,className){
 const rows=Array.isArray(data)?data:data?.changes??data?.buffsNerfs??data?.records;
 if(!Array.isArray(rows))throw Error('Invalid changes archive');
 return rows.flatMap(r=>{
  if(!r||typeof r.class!=='string'||r.class.toLowerCase()!==className||!Number.isSafeInteger(r.id)||r.id<1||!text(r.name,200))return [];
  const changes=Array.isArray(r.changes)?r.changes.slice(0,40).flatMap(c=>{if(!c||!text(c.field,120))return [];return [{field:text(c.field,120),rank:text(c.rank,80),before:text(c.before),after:text(c.after),dataOnly:c.dataOnly===true}]}):[];
  return [{id:r.id,name:text(r.name,200),direction:directions.has(r.direction)?r.direction:'changed',type:text(r.type,50),date:/^\d{4}-\d{2}-\d{2}$/.test(r.date??'')?r.date:null,build:text(r.build,60),about:text(r.about,300),dataOnly:r.dataOnly===true,changes,moreChanges:Number.isSafeInteger(r.moreChanges)&&r.moreChanges>0?r.moreChanges:0}];
 });
}
export async function readArchivedClassChanges(read,className,{limit=25,offset=0,build}={}){
 const first=await read('buffs-nerfs',{limit:100,offset:0});
 if(!first||!Array.isArray(first.data)||!Number.isSafeInteger(first.meta?.total)||first.meta.total<0||first.meta.total>5000)throw Error('Class changes archive unavailable');
 const total=first.meta.total;
 const pages=[first,...await Promise.all(Array.from({length:Math.max(0,Math.ceil(total/100)-1)},(_,i)=>read('buffs-nerfs',{limit:100,offset:(i+1)*100})))];
 if(pages.some((p,i)=>!p||!Array.isArray(p.data)||p.data.length!==Math.min(100,total-i*100)||p.meta.total!==total||p.meta.build!==first.meta.build))throw Error('Incomplete class changes archive');
 const rows=pages.flatMap(p=>normalizeClassChanges(p.data,className)).filter(r=>!build||r.build===build).sort((a,b)=>(b.date??'').localeCompare(a.date??''));
 return {data:rows.slice(offset,offset+limit),total:rows.length,dataSource:'supabase-provider-archive'};
}
