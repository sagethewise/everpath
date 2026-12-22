export type ClassSpec={slug:string;name:string;role:'Tank'|'Healer'|'DPS';key:string};
export const classGuides:Record<string,{name:string;specs:ClassSpec[]}>;
export const classPages:string[];
export function classPath(className:string,key?:string):string;
export function classRoute(path:string):{className:string;spec:ClassSpec|null}|null;
export function classMeta(route:{className:string;spec:ClassSpec|null}):Record<'en'|'tr'|'de',[string,string]>;
