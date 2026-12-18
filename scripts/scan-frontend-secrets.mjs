import {readdir,readFile,lstat} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {pathToFileURL} from 'node:url';
const names=['FOREVERDB_API_KEY','SUPABASE_SERVICE_ROLE_KEY','SUPABASE_SECRET_KEY','BLIZZARD_CLIENT_SECRET','API_WINDOW_KEY','VERCEL_TOKEN','DATABASE_URL','POSTGRES_PASSWORD'];
export async function scanFrontend(root,env=process.env){
 const findings=[];let files=0;
 const values=names.flatMap(name=>{const value=env[name];return typeof value==='string'&&value.length>=8?[{name,variants:[value,JSON.stringify(value).slice(1,-1),encodeURIComponent(value),Buffer.from(value).toString('base64')]}]:[]});
 async function visit(path){
  const stat=await lstat(path);
  if(stat.isSymbolicLink()){findings.push({file:relative(root,path),kind:'unexpected-symlink'});return}
  if(stat.isDirectory()){for(const name of await readdir(path))await visit(resolve(path,name));return}
  if(!stat.isFile())return;
  files++;const bytes=await readFile(path),body=bytes.toString('utf8'),file=relative(root,path);
  for(const {name,variants} of values)if(variants.some(v=>body.includes(v)))findings.push({file,kind:'server-secret-value',name});
  if(/sb_secret_[A-Za-z0-9_-]{16,}/.test(body))findings.push({file,kind:'supabase-secret-pattern'});
  for(const token of body.matchAll(/eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}/g)){
   try{if(JSON.parse(Buffer.from(token[0].split('.')[1],'base64url').toString()).role==='service_role')findings.push({file,kind:'service-role-jwt'})}catch{}
  }
  if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(body))findings.push({file,kind:'private-key'});
  if(/(?:^|\/)\.env(?:\.|$)/.test(file.replaceAll('\\','/')))findings.push({file,kind:'environment-file'});
 }
 await visit(resolve(root));if(!files)throw Error('No frontend files to scan');return {files,findings};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const result=await scanFrontend(resolve(process.argv[2]??'dist'));
 console.log('Frontend secret scan: '+result.files+' files, '+result.findings.length+' findings');
 for(const finding of result.findings)console.error(JSON.stringify(finding));
 if(result.findings.length)process.exitCode=1;
}
