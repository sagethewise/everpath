#!/usr/bin/env node
/** Read-only Blizzard Forever mount importer. Never replace data after partial/failed index. */
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {collectionFields} from './collection-fields.mjs';
import {mountDisplayId,mountMediaUrl} from './mount-media.mjs';
import {getToken} from './import-blizzard.mjs';
import {probeConfiguration} from './probe-blizzard.mjs';

export function mountRecord(entry,detail,media){
 const id=Number(entry?.id);
 if(!Number.isSafeInteger(id)||id<=0||typeof entry?.name!=='string')return null;
 const fields=collectionFields(entry,detail);
 const href=fields?mountMediaUrl(media):null;
 const imageUrl=typeof href==='string'&&/^https:\/\//i.test(href)?href:null;
 return {id,name:entry.name,description:fields?.description??null,imageUrl,source:fields?.source??null,sourceType:fields?.sourceType??null,sourceDescription:fields?.sourceDescription??null,zone:fields?.zone??null,faction:fields?.faction??null,requirements:fields?.requirements??null,mountItemId:fields?.itemId??null};
}
export function extractMountEntries(json){
 if(!Array.isArray(json?.mounts))throw Error('Mount index has no mounts array; no files changed.');
 return json.mounts.map(x=>({id:x?.id,name:x?.name})).filter(x=>Number.isSafeInteger(x.id)&&x.id>0&&typeof x.name==='string'&&x.name.trim()).sort((a,b)=>a.id-b.id);
}
export async function importMounts({config,token,fetcher=fetch,limit=1000,delayMs=130}={}){
 if(!/^static-forever-(eu|us|kr|tw)$/.test(config?.namespace)||config.namespace!==`static-forever-${config.region}`)throw Error('Static Forever namespace required');
 const root=`https://${config.region}.api.blizzard.com`;
 async function get(endpoint,optional=false){
  const url=new URL(root+endpoint);url.searchParams.set('namespace',config.namespace);url.searchParams.set('locale',config.locale);
  const response=await fetcher(url.toString(),{headers:{Authorization:`Bearer ${token}`,Accept:'application/json'},signal:AbortSignal.timeout(20000)});
  if(!response.ok){if(optional)return null;throw Error(`${endpoint}: HTTP ${response.status}; existing mount data preserved.`);}
  return response.json();
 }
 const index=await get('/data/wow/mount/index');
 const entries=extractMountEntries(index);
 if(entries.length===0)throw Error('No valid mount records returned; existing data preserved.');
 const selected=entries.slice(0,limit),mounts=[],errors=[];
 for(const entry of selected){
  let detail=null,media=null;
  try{detail=await get(`/data/wow/mount/${entry.id}`,true);const display=collectionFields(entry,detail)?mountDisplayId(detail):null;if(display)media=await get(`/data/wow/media/creature-display/${display}`,true);}catch(e){errors.push({id:entry.id,message:e instanceof Error?e.message:'Unknown error'});}
  mounts.push(mountRecord(entry,detail,media));
  if(delayMs)await new Promise(r=>setTimeout(r,delayMs));
 }
 return {schemaVersion:1,status:'api-imported-unverified',namespace:config.namespace,importedAt:new Date().toISOString(),limited:selected.length<entries.length,mounts:mounts.filter(Boolean),errors,coverage:{discovered:entries.length,processed:mounts.length,withImages:mounts.filter(m=>m?.imageUrl).length}};
}
async function main(){
 const args=process.argv.slice(2),pos=args.indexOf('--limit');
 const limit=pos>=0?Number(args[pos+1]):1000;
 if(!Number.isSafeInteger(limit)||limit<1||limit>2000)throw Error('--limit must be between 1 and 2000');
 const config=probeConfiguration({...process.env,BLIZZARD_NAMESPACE:process.env.BLIZZARD_NAMESPACE||'static-forever-eu'});
 const token=await getToken({id:process.env.BLIZZARD_CLIENT_ID,secret:process.env.BLIZZARD_CLIENT_SECRET});
 const result=await importMounts({config,token,limit});
 const file=path.resolve('src/data/blizzard-mounts.json');await mkdir(path.dirname(file),{recursive:true});
 const tmp=file+'.tmp';await writeFile(tmp,JSON.stringify(result,null,2)+'\n');await rename(tmp,file);
 console.log(`Mount catalog: ${result.mounts.length}/${result.coverage.discovered} Forever records, ${result.coverage.withImages} images; ${result.errors.length} detail issues. File: ${file}`);
 console.log('Acquisition, faction restrictions, drop rates and availability remain unverified.');
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)main().catch(e=>{console.error(e.message);process.exitCode=1});
