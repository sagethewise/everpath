import type {CharacterSnapshot} from './character-progress.mjs';
export const ACCOUNT_ORIGIN:string,ACCOUNT_ENDPOINT:string;
export type CloudMeta={profile:string;revision:number;updatedAt:string};
export type CloudRecord=CloudMeta&{snapshot:CharacterSnapshot};
export type CloudAccount={account:string;profiles:CloudMeta[]};
export function decodeAccount(v:unknown):CloudAccount;
export function decodeRecord(v:unknown,account:string,profile:string):CloudRecord|null;
export function canonicalSnapshot(v:unknown):string;
export function compareSnapshot(a:unknown,b:unknown):boolean;
export class AccountError extends Error{status:number;constructor(status:number)}
export function accountRequest(base:string,path?:string,options?:RequestInit,fetcher?:typeof fetch):Promise<unknown>;
