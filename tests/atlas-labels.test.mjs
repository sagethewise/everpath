import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import ts from 'typescript';
const load=async path=>import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64'));
const tr=(en,t)=>t,en=v=>v;
test('record descriptions are translated without changing the stored text',async()=>{
 const {recordText}=await load('../src/lib/atlas-labels.ts');
 assert.equal(recordText('Quest giver · Level 12–14 · 5 players',tr),'Görev veren · Seviye 12–14 · 5 oyuncu');
 assert.equal(recordText('Gossip · QuestGiver · Quest giver · Vendor',tr),'Görev veren · Satıcı');
 assert.equal(recordText('Gossip · QuestGiver · Quest giver',en),'Quest giver');
 assert.equal(recordText('Farmer Saldean',tr),'Farmer Saldean');
});
test('zone levels are named in the reader language',async()=>{
 const {zoneLevelLabel,isCapitalCity}=await load('../src/data/zone-levels.ts');
 assert.equal(zoneLevelLabel('Westfall',tr),'Seviye 10–17');assert.equal(zoneLevelLabel('Orgrimmar',tr),'Başkent');
 assert.ok(isCapitalCity('Stormwind City'));assert.equal(zoneLevelLabel('Westfall'),'Levels 10–17');
});
test('status texts fall back to the original when no translation exists',async()=>{
 const {uiMessage}=await load('../src/lib/ui-messages.ts');
 assert.equal(uiMessage('Copied.',tr),'Kopyalandı.');assert.equal(uiMessage('Something new',tr),'Something new');assert.equal(uiMessage('',tr),'');
});
