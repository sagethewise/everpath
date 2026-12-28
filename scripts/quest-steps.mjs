import {readFileSync} from 'node:fs';
/**
 * Baked from the quest archive: who gives a quest and where, what it asks for, the class it belongs to and
 * the pieces the Dungeon Set 2 quests give. {id: [giver, place, [[objective, count]], class?, [[itemId, item]]?]}
 */
let rows;
const row=id=>(rows??=JSON.parse(readFileSync(new URL('../src/data/quest-steps.json',import.meta.url),'utf8')))[id];
export function questStep(id){
 const r=row(id);if(!r)return {};
 const [giver,place,goals,heroClass]=r;
 return {...(giver||place||goals.length?{step:{giver,place,goals:goals.map(([name,count])=>({name,count}))}}:{}),...(heroClass?{heroClass}:{})};
}
export const setRewards=id=>(row(id)?.[4]??[]).map(([itemId,name])=>({id:String(itemId),name,kind:'fixed',evidence:'classic'}));
