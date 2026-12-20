import {validateSnapshot} from './character-progress.mjs';
import {validProfile} from './quest-progress.mjs';
export const ACCOUNT_ORIGIN='https://zindangunlukleri.com';
export const ACCOUNT_ENDPOINT='/api/character-account';
const accountPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validRev=n=>Number.isInteger(n)&&n>=1&&n<=2147483647;
function meta(v){if(!v||!validProfile(v.profile)||!validRev(v.revision)||typeof v.updatedAt!=='string'||!Number.isFinite(Date.parse(v.updatedAt)))throw Error('Invalid cloud record');return {profile:v.profile,revision:v.revision,updatedAt:v.updatedAt}}
export function decodeAccount(v){if(!v||!accountPattern.test(v.account??'')||!Array.isArray(v.profiles)||v.profiles.length>100)throw Error('Invalid account');return {account:v.account,profiles:v.profiles.map(meta)}}
export function decodeRecord(v,account,profile){if(!v||v.account!==account)throw new AccountError(409);if(v.record===null)return null;const m=meta(v.record),snapshot=validateSnapshot(v.record.snapshot);if(m.profile!==profile||snapshot.profile!==profile)throw new AccountError(409);return {...m,snapshot}}
export function canonicalSnapshot(v){const s=validateSnapshot(v);return JSON.stringify({...s,quests:Object.fromEntries(Object.entries(s.quests).sort()),skills:Object.fromEntries(Object.entries(s.skills).sort()),abilities:[...s.abilities].sort()})}
export function compareSnapshot(a,b){return canonicalSnapshot(a)===canonicalSnapshot(b)}
export class AccountError extends Error{constructor(status){super('Account request failed');this.status=status}}
export async function accountRequest(base,path='',options={},fetcher=fetch){
 if(base!==''&&base!==ACCOUNT_ORIGIN)throw Error('Untrusted account origin');
 const response=await fetcher(base+ACCOUNT_ENDPOINT+path,{...options,credentials:'include',cache:'no-store',redirect:'error',headers:{...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});
 if(!response.ok)throw new AccountError(response.status);
 return response.json();
}
