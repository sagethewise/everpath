export type AtlasCategory={id:string;label:string;color:string;glyph:string};
export const ATLAS_CATEGORIES:AtlasCategory[];
export function atlasCategory(id:string):AtlasCategory;
export function npcCategories(npc:{name?:string;title?:string|null;specialty?:string|null;vendorType?:string;services?:string[];roles?:string[];kind?:string;isVendor?:boolean}):string[];
export function entryCategory(entry:{category?:string;kind?:string;profession?:string;name?:string;title?:string|null;roles?:string[];isVendor?:boolean}):AtlasCategory;
export function npcInGroup(entry:{categories?:string[];roles?:string[];isVendor?:boolean},group:string):boolean;
