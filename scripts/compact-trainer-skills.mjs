/** Keeps only what the browser needs: the skill a trainer asks for, when every trainer agrees on that exact lesson. */
export const lessonKey=(id,name)=>id+':'+name.trim().toLowerCase();
export function compactTrainerSkills(trainers){
 const skills=new Map();
 for(const trainer of trainers.records)for(const lesson of trainer.lessons){
  if(!Number.isSafeInteger(lesson.skill)||lesson.skill<1)continue;
  const key=lessonKey(lesson.id,lesson.name);
  skills.set(key,skills.has(key)&&skills.get(key)!==lesson.skill?null:lesson.skill);
 }
 return [...skills].filter(([,skill])=>skill!==null);
}
