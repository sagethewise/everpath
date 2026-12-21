export type RecipeQuestRow={id:number;name:string;faction:string|null;zone:string|null;requiredLevel:number|null;status:'indexed'|'detailed';candidateVersions:string[];candidateSkill:number|null;curatedSources:string[];recipes:{spellId:number;name:string;learnAtSkill:number|null;skillSource:string|null;inForeverClient:boolean|null}[]};
export function matchRecipeQuests(rows:RecipeQuestRow[],id:number,name:string):RecipeQuestRow[];
export function standaloneProfessionQuests(rows:RecipeQuestRow[]):RecipeQuestRow[];
