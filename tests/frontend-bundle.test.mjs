import test from 'node:test';
import assert from 'node:assert/strict';
import {staticFiles,measureBundle} from '../scripts/report-frontend-bundle.mjs';
const graph={entry:{isEntry:true,file:'entry.js',imports:['shared'],css:['base.css'],dynamicImports:['route']},shared:{file:'shared.js',css:['base.css'],imports:['entry']},route:{isDynamicEntry:true,file:'route.js',imports:['shared'],css:['route.css']}};
test('initial graph deduplicates assets and excludes dynamic imports',()=>assert.deepEqual(staticFiles(graph,['entry']),['base.css','entry.js','shared.js']));
test('route report excludes already loaded initial dependencies',()=>{const r=measureBundle(graph,()=>Buffer.alloc(10));assert.equal(r.initial.js.raw,20);assert.equal(r.initial.css.raw,10);assert.equal(r.routes[0].raw,20);assert.deepEqual(r.failures,[])});
test('budget detects oversized initial and deferred chunks',()=>{const r=measureBundle(graph,file=>Buffer.alloc(file.endsWith('.js')?510000:10));assert.ok(r.failures.some(x=>x.startsWith('initialJsRaw')));assert.ok(r.failures.some(x=>x.startsWith('route.js:')))});
test('invalid manifest dependency is not silently ignored',()=>assert.throws(()=>staticFiles({entry:{imports:['missing']}},['entry']),/Missing manifest entry/));
