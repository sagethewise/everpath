export type JournalTab='location'|'overview'|'quests'|'strategy'|'bosses'|'trash'|'prep';
export function journalTabs(kind:string):JournalTab[];
export function showInstanceAccess(kind:string,tab:string):boolean;

export function instanceIdentity(instance:{wingSlug?:string;slug?:string;id?:number|null;name:string}):string;
export function journalPanelKey(instance:{wingSlug?:string;slug?:string;id?:number|null;name:string},tab:string):string;
