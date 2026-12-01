export type JournalKind = 'quest'|'npc'|'resource'|'pet'|'mount'|'recipe'|'zone'|'instance';
export type JournalEntry = {id:string;kind:JournalKind;name:string;zone:string;note:string;status:'planned'|'visited'};
export const JOURNAL_KEY:string;
export function normalizeAtlas(value:unknown):string;
export function hasAtlasCoordinates(entry:{zone:string;x?:number|null;y?:number|null},zone:string):boolean;
export function validateJournal(raw:unknown):JournalEntry[];
export function mergeJournal(current:JournalEntry[],incoming:JournalEntry[]):JournalEntry[];

export function visibleAtlasPins<T extends {id:string;zone:string;x?:number|null;y?:number|null}>(entries:T[],zone:string,selectedId:string|null):T[];

export function atlasPositionPins<T extends {id:string;zone:string;x?:number|null;y?:number|null;positions?:{zone:string;x:number;y:number;source?:string}[]}>(entries:T[],zone:string,selectedId:string|null):(T&{ownerId?:string})[];
