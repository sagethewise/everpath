import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const layout=readFileSync(new URL('../src/components/Layout.tsx',import.meta.url),'utf8');
const home=readFileSync(new URL('../src/views/Home.tsx',import.meta.url),'utf8');
test('navigation only contains primary routes and secondary destinations are on Home',()=>{
 const links=layout.slice(layout.indexOf(' const links:'),layout.indexOf(' const footerLinks:'));
 assert.deepEqual([...links.matchAll(/\['([^']+)',t\(/g)].map(r=>r[1]),['home','professions','dungeons','atlas','auction']);
 for(const route of ['quest-catalogue','spell-catalogue','item-catalogue','character-progress','mounts','workshop'])assert.ok(home.includes("#/"+route),route);
 assert.match(home,/VITE_ENABLE_CLASS_WORKSHOP==='true'/);
});
