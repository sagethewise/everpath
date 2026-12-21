export type JournalTab='overview'|'quests'|'strategy'|'bosses'|'trash'|'prep';
export function journalTabs(kind:string):JournalTab[];
export function showInstanceAccess(kind:string,tab:string):boolean;
