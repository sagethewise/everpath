export const MAIN_SITE:string;
export const raids:string[];
export const dungeonSlugs:string[];
export function movedAddress(address:string,language?:string):string|null;
export function recordAddress(address:string):string|null;
export function movedRedirects():{source:string;destination:string;permanent:boolean;has?:{type:string;key:string;value:string}[]}[];
