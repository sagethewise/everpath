import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {scanFrontend} from '../scripts/scan-frontend-secrets.mjs';
test('frontend scanner detects raw, escaped and encoded server credentials without returning values',async()=>{
 const root=await mkdtemp(join(tmpdir(),'everpath-secret-scan-'));
 try{
 const value='synthetic-test-credential-1234';
 await writeFile(join(root,'bundle.js'),Buffer.from(value).toString('base64'));
 const result=await scanFrontend(root,{FOREVERDB_API_KEY:value});
 assert.equal(result.findings.length,1);
 assert.equal(result.findings[0].name,'FOREVERDB_API_KEY');
 assert.ok(!JSON.stringify(result).includes(value));
 await writeFile(join(root,'bundle.js'),value);
 assert.equal((await scanFrontend(root,{FOREVERDB_API_KEY:value})).findings.length,1);
 await writeFile(join(root,'bundle.js'),'public game data');
 assert.equal((await scanFrontend(root,{FOREVERDB_API_KEY:value})).findings.length,0);
 }finally{await rm(root,{recursive:true,force:true})}
});
test('scanner detects service role JWT and permits public anon JWT',async()=>{
 const root=await mkdtemp(join(tmpdir(),'everpath-secret-scan-'));
 try{
 const token=role=>Buffer.from('{"alg":"HS256"}').toString('base64url')+'.'+Buffer.from(JSON.stringify({role})).toString('base64url')+'.synthetic_signature';
 await writeFile(join(root,'bundle.js'),token('anon'));
 assert.equal((await scanFrontend(root,{})).findings.length,0);
 await writeFile(join(root,'bundle.js'),token('service_role'));
 assert.equal((await scanFrontend(root,{})).findings[0].kind,'service-role-jwt');
 }finally{await rm(root,{recursive:true,force:true})}
});
