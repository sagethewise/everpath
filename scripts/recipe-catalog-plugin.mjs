import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {gzipSync,brotliCompressSync} from 'node:zlib';
import {packRecipeCatalog,unpackRecipeCatalog} from './compact-recipe-catalog.mjs';
const source=new URL('../src/data/blizzard-recipes.json',import.meta.url);
const id='virtual:everpath-recipes',resolved='\0'+id;
export function recipeCatalogPlugin(){
 return {name:'everpath-compact-recipes',resolveId(value){if(value===id)return resolved},load(value){
  if(value!==resolved)return;
  this.addWatchFile(fileURLToPath(source));
  const original=JSON.parse(readFileSync(source,'utf8'));
  const packed=packRecipeCatalog(original);
  const raw=JSON.stringify(original),compact=JSON.stringify(packed);
  const code='const unpack='+unpackRecipeCatalog.toString()+';export default unpack('+compact+');';
  const size=s=>({bytes:Buffer.byteLength(s),gzip:gzipSync(s).length,brotli:brotliCompressSync(s).length});
  console.log('Recipe catalog transport: '+JSON.stringify({original:size(raw),packed:size(code),recipes:original.recipes.length}));
  return code;
 }};
}
