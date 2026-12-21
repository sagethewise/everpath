const kinds=new Set(['trainer','vendor','drop','npc','quest']);
export function recipeAtlasHref(target){
 if(!target||!kinds.has(target.kind)||!Number.isSafeInteger(target.id)||target.id<1||!target.name||!target.zone)return null;
 const mode=target.kind==='quest'?'quests':target.kind==='trainer'?'trainers':'npcs';
 const id=target.kind==='quest'?'quest-id:'+target.id:'recipe-source:'+target.kind+':'+target.id;
 const params=new URLSearchParams({mode,zone:target.zone,q:target.name,id});
 return '#/atlas?'+params;
}
export function readRecipeSourceId(id){
 const match=typeof id==='string'?/^recipe-source:(trainer|vendor|drop|npc):([1-9][0-9]{0,8})$/.exec(id):null;
 return match?{kind:match[1],id:Number(match[2])}:null;
}
