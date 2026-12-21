// Only explicitly associated recipe ID AND name. A profession candidate alone
// is not proof that a quest teaches or rewards a particular recipe.
export function matchRecipeQuests(rows,id,name){
 const normalized=name.trim().toLowerCase();
 return rows.filter(q=>q.recipes.some(r=>r.spellId===id&&r.name.trim().toLowerCase()===normalized));
}
export function standaloneProfessionQuests(rows){
 return rows.filter(q=>q.recipes.length===0);
}
