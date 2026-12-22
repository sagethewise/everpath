type Meta=[title:string,description:string];
export const SITE:string;
export const pageMeta:Record<string,Record<'en'|'tr'|'de',Meta>>;
export const privatePages:string[];
export function fullTitle(title:string):string;
