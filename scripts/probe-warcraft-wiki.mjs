/** Bounded, read-only MediaWiki pilot. No credentials or automatic publishing. */
import {writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const endpoint='https://warcraft.wiki.gg/api.php';
const title='Druid abilities (Forever)';
const agent='EverpathDataPilot/0.1 (+https://everpath.zindangunlukleri.com; contact: info.dungeondiaries@zindangunlukleri.com)';
export async function probeWiki({fetchImpl=fetch}={}){
 const checkedAt=new Date().toISOString();
 const result={checkedAt,source:'warcraft-wiki',gameVersion:'forever',title,license:'CC-BY-SA-4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',status:'unverified',revision:null,sections:[],publishable:false};
 async function request(params){
  const url=new URL(endpoint);for(const [key,value] of Object.entries({format:'json',formatversion:'2',...params}))url.searchParams.set(key,value);
  const response=await fetchImpl(url,{headers:{'User-Agent':agent,Accept:'application/json'},signal:AbortSignal.timeout(15000),redirect:'error'});
  if(!response.ok)throw Object.assign(new Error('HTTP '+response.status),{httpStatus:response.status,retryAfter:response.headers.get('retry-after')});
  if(!(response.headers.get('content-type')??'').includes('json'))throw Error('Expected JSON response');
  const data=await response.json();if(data.error)throw Error('MediaWiki API error: '+String(data.error.code));return data;
 }
 try{
  const query=await request({action:'query',titles:title,prop:'revisions',rvprop:'ids|timestamp',redirects:'1'});
  const page=query.query?.pages?.[0],rev=page?.revisions?.[0];
  if(page?.missing||page?.title!==title||!Number.isSafeInteger(rev?.revid))throw Error('Exact Forever page / revision not verified');
  result.revision={id:rev.revid,timestamp:rev.timestamp,url:'https://warcraft.wiki.gg/wiki/Special:PermanentLink/'+rev.revid};
  const parsed=await request({action:'parse',oldid:String(rev.revid),prop:'sections'});
  if(parsed.parse?.revid!==rev.revid||parsed.parse?.title!==title||!Array.isArray(parsed.parse?.sections))throw Error('Revision or section mismatch');
  result.sections=parsed.parse.sections.map(s=>({index:String(s.index),heading:String(s.line),level:String(s.level)}));
  result.status='metadata-verified'; // Still requires table extraction, rights review, and comparison.
 }catch(error){result.status='blocked-or-unverified';result.error=String(error.message);result.httpStatus=error.httpStatus??null;result.retryAfter=error.retryAfter??null;}
 return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=await probeWiki();await mkdir('imports/wiki-pilot',{recursive:true});await writeFile('imports/wiki-pilot/probe.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));if(result.status!=='metadata-verified')process.exitCode=1;
}
