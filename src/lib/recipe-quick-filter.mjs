// Requirements are confirmed skill thresholds, not proof of recipe ownership,
// trainer availability or a guaranteed skill-up. Unknown stays separate.
export function filterRecipeCatalogue(recipes,{query,filter,currentSkill,minRequired,maxRequired,sort},requirement){
 const search=query.trim().toLowerCase();
 return recipes.map(recipe=>({recipe,required:requirement(recipe)})).filter(({recipe:r,required:req})=>{
  if(![r.name,r.category,r.tierName,...r.reagents.map(m=>m.name)].join(' ').toLowerCase().includes(search))return false;
  if((minRequired!==null||maxRequired!==null)&&(req===null||minRequired!==null&&req<minRequired||maxRequired!==null&&req>maxRequired))return false;
  return filter==='all'||filter==='unknown'&&req===null||filter==='available'&&req!==null&&req<=currentSkill||filter==='locked'&&req!==null&&req>currentSkill;
 }).sort((a,b)=>sort==='name'?a.recipe.name.localeCompare(b.recipe.name):(a.required??Infinity)-(b.required??Infinity)||a.recipe.name.localeCompare(b.recipe.name)).map(({recipe})=>recipe);
}
