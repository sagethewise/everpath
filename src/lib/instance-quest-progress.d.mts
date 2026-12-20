import type {Progress} from './eligibility-model.mjs';
type AccessRow={scope:string;requirement:string;evidence:string;quest:{id:number;status:string}|null};
export function canonicalAccessQuest(row:AccessRow):number|null;
export function entryQuestProgress(rows:AccessRow[],progress:Record<number,Progress>):{total:number;completed:number;active:number;otherRequirements:number};
