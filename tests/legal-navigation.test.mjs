import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=async name=>import('data:text/javascript,'+encodeURIComponent(readFileSync(new URL('../src/lib/'+name,import.meta.url),'utf8').replace(/ as const;/,';').replace(/^export type .*$/gm,'').replace(/ as LegalSlug\[\]/,'').replace(/\(value:string\):value is LegalSlug/,'(value)')));
test('footer legal titles match the full documents, which load only on legal pages',async()=>{
 const {legalTitles}=await load('legal-navigation.ts'),{legalDocuments}=await load('legal-documents.ts');
 assert.deepEqual(legalTitles,Object.fromEntries(Object.entries(legalDocuments).map(([locale,pages])=>[locale,Object.fromEntries(Object.entries(pages).map(([slug,[title]])=>[slug,title]))])));
});
