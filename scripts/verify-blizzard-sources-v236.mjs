#!/usr/bin/env node
/** Read-only bounded audit. Does not change Everpath catalogues. */
import fs from 'node:fs';import path from 'node:path';
import {sourceConfig,accessToken,query,itemSummary,compareItems,provenance} from './lib/blizzard-data-sources-v236.mjs';
const root=path.resolve(process.argv[2]||process.cwd());
if(!fs.existsSync(path.join(root,'package.json'))){console.error('Everpath project folder / package.json not found');process.exit(2)}
const offline=process.argv.includes('--offline');
const env={...process.env};
const dotenv=path.join(root,'.env');
if(fs.existsSync(dotenv))for(const line of fs.readFileSync(dotenv,'utf8').split(/\r?\n/)){
  const m=line.match(/^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*(.*?)\s*$/);if(!m||env[m[1]])continue;
  const val=m[2].replace(/\s+#.*$/,'').trim();env[m[1]]=/^(['"]).*\1$/.test(val)?val.slice(1,-1):val;
}
let config;try{config=sourceConfig(env)}catch(err){console.error(err.message);process.exit(2)}
const report={schemaVersion:1,tool:'Everpath Blizzard Source Integration v2.3.6',generatedAt:new Date().toISOString(),readOnly:true,config,provenance:{forever:provenance('foreverStatic'),classic:provenance('classicStatic')},checks:[],comparisons:[],notes:['Only bounded item metadata is queried; no raw JSON or credentials are stored.','Classic is reference data and never overrides Forever.','This does not provide NPC service or spawn positions.']};
const ids=[19019,2840,2589];
if(offline){report.notes.push('Offline execution; no network requests.')}else{
 try{
   const token=await accessToken(env);
   for(const id of ids){
     const results={};
     for(const source of ['foreverStatic','classicStatic']){
       const response=await query({config,source,resource:`/item/${id}`,token});
       report.checks.push({source,resource:`/item/${id}`,status:response.status,ok:response.ok});
       results[source]=response.ok?itemSummary(response.data):null;
     }
     report.comparisons.push({itemId:id,forever:results.foreverStatic,classic:results.classicStatic,comparison:compareItems(results.foreverStatic,results.classicStatic)});
   }
   for(const source of ['classicStatic','classicDynamic']){
     const resource=source==='classicStatic'?'/playable-class/index':'/ruleset/index';
     const result=await query({config,source,resource,token});
     report.checks.push({source,resource,status:result.status,ok:result.ok});
   }
 }catch(e){report.notes.push(`Audit interrupted: ${e instanceof Error?e.message.replace(/(client[_ -]?secret|access[_ -]?token)\s*[:=]\s*\S+/gi,'[redacted]'):'request failed'}`)}
}
const dest=path.join(root,'imports','staging','api-readiness','blizzard-source-integration-v236.json');
fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n');
console.log('Everpath source adapter report:',dest);console.log('Checks:',report.checks.map(x=>`${x.source} ${x.resource}: ${x.status??'not-run'}`).join(' | ')||'offline');
