import type {RotationList} from '../data/guides/types';
const MAIN=['Single target','Tank'],BESIDE=/^(Opening|Before the fight|Pull|Group|Several targets|3 or more|Three or more)/;
const height=(lists:RotationList[])=>lists.reduce((sum,l)=>sum+l.steps.length+1,0);
/** The list pressed most of the fight gets the right column; the opening and several targets always stay on the left.
 *  The rest (cooldowns, danger, mana) moves under the main list while that makes the columns more even. */
export function splitLists(lists:RotationList[]){
 const known=lists.filter(l=>MAIN.includes(l.title[1]));
 const main=known.length?known:[lists.reduce((a,b)=>b.steps.length>a.steps.length?b:a)];
 const side=lists.filter(l=>!main.includes(l));
 for(const list of [...side].reverse()){
  if(BESIDE.test(list.title[1])||side.length<2)continue;
  const gap=Math.abs(height(side)-height(main)),moved=Math.abs(height(side)-height(main)-2*height([list]));
  if(moved<gap){side.splice(side.indexOf(list),1);main.push(list)}
 }
 const inOrder=(part:RotationList[])=>lists.filter(l=>part.includes(l));
 return {side:inOrder(side),main:[...main.slice(0,known.length||1),...inOrder(main.slice(known.length||1))]};
}
