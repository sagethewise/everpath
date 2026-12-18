// Preserve the original strict uniqueness rule across all trainers.
export function compactTrainerSkills(trainers){
 const groups=new Map();
 for(const trainer of trainers.records)for(const lesson of trainer.lessons){
  if(typeof lesson.skill!=='number'||!Number.isSafeInteger(lesson.skill)||lesson.skill<1)continue;
  const key=lesson.name.trim().toLowerCase();
  const existing=groups.get(key);
  if(!existing)groups.set(key,{id:lesson.id,skill:lesson.skill,conflict:false});
  else if(!Object.is(existing.id,lesson.id)&&existing.id!==lesson.id||existing.skill!==lesson.skill)existing.conflict=true;
 }
 return [...groups].filter(([,v])=>!v.conflict).map(([name,v])=>[name,v.skill]);
}
