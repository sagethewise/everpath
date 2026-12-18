import {readFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gzipSync,brotliCompressSync,constants} from 'node:zlib';
// Limits use decimal bytes, with headroom above the verified 18 Dec 2026 baseline.
export const budgets={initialJsRaw:350000,initialJsGzip:110000,initialCssRaw:180000,initialCssGzip:38000,chunkRaw:500000};
export function staticFiles(manifest,roots){
 const visited=new Set(),files=new Set();
 function visit(key){
  if(visited.has(key))return;
  const entry=manifest[key];if(!entry)throw Error('Missing manifest entry: '+key);
  visited.add(key);if(entry.file&&/\.(js|css)$/.test(entry.file))files.add(entry.file);
  for(const css of entry.css??[])files.add(css);
  for(const dep of entry.imports??[])visit(dep);
 }
 for(const root of roots)visit(root);
 return [...files].sort();
}
export function measureBundle(manifest,read){
 const roots=Object.keys(manifest).filter(k=>manifest[k].isEntry);
 if(!roots.length)throw Error('No bundle entry found');
 const sizes=new Map();
 function measure(file){
  if(!sizes.has(file)){const b=read(file);sizes.set(file,{raw:b.length,gzip:gzipSync(b).length,brotli:brotliCompressSync(b,{params:{[constants.BROTLI_PARAM_QUALITY]:6}}).length})}
  return sizes.get(file);
 }
 const initial=staticFiles(manifest,roots);
 const sum=files=>files.reduce((total,file)=>{const n=measure(file);return {raw:total.raw+n.raw,gzip:total.gzip+n.gzip,brotli:total.brotli+n.brotli}}, {raw:0,gzip:0,brotli:0});
 const js=sum(initial.filter(f=>f.endsWith('.js'))),css=sum(initial.filter(f=>f.endsWith('.css')));
 const routes=Object.keys(manifest).filter(k=>manifest[k].isDynamicEntry).map(key=>({key,...sum(staticFiles(manifest,[key]).filter(f=>!initial.includes(f)))}));
 const chunks=[...new Set(Object.values(manifest).map(v=>v.file).filter(f=>f?.endsWith('.js')))].map(file=>({file,...measure(file)})).sort((a,b)=>b.raw-a.raw);
 const failures=[];
 for(const [key,value] of Object.entries({initialJsRaw:js.raw,initialJsGzip:js.gzip,initialCssRaw:css.raw,initialCssGzip:css.gzip}))if(value>budgets[key])failures.push(key+': '+value+' > '+budgets[key]);
 for(const chunk of chunks)if(chunk.raw>budgets.chunkRaw)failures.push(chunk.file+': '+chunk.raw+' > '+budgets.chunkRaw);
 return {initial:{js,css,files:initial},routes,chunks,failures};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const root=resolve(process.argv[2]??'dist');
 const manifest=JSON.parse(readFileSync(resolve(root,'.vite/manifest.json'),'utf8'));
 const report=measureBundle(manifest,file=>{const path=resolve(root,file);if(relative(root,path).startsWith('..'))throw Error('Invalid manifest path');return readFileSync(path)});
 console.log('Bundle initial: '+JSON.stringify(report.initial));
 console.log('Bundle deferred static dependency graphs (excluding initial assets): '+JSON.stringify(report.routes));
 console.log('Bundle JS chunks: '+JSON.stringify(report.chunks));
 console.log('Bundle budget: '+(report.failures.length?'FAIL':'PASS'));
 for(const f of report.failures)console.error(f);
 if(report.failures.length)process.exitCode=1;
}
