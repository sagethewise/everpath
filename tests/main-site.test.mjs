import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import names from '../src/data/instance-names.json' with {type:'json'};
import {classPages} from '../src/lib/class-path.mjs';
import {dungeonTactics} from '../src/data/dungeon-tactics.ts';
import {wingBosses} from '../scripts/guide-html.mjs';
import {MAIN_SITE,movedAddress,movedRedirects,recordAddress} from '../src/lib/main-site.mjs';
const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
/** Follows vercel.json the way the host does: the first rule whose source and conditions match. */
function follow(address,language){
 const [path,query='']=address.split('?'),params=new URLSearchParams(query);
 for(const r of config.redirects){
  const keys=[],pattern=r.source.replace(/:(\w+)\(([^)]*(?:\([^)]*\))?[^)]*)\)/g,(_,k,p)=>{keys.push(k);return '('+p+')'});
  const m=new RegExp('^'+pattern+'$').exec(path);if(!m)continue;
  const values=Object.fromEntries(keys.map((k,i)=>[k,m[i+1]]));
  const ok=(r.has??[]).every(c=>{const v=c.type==='header'?language:params.get(c.key);if(v==null)return false;const hit=new RegExp('^'+c.value+'$').exec(v);if(hit)Object.assign(values,hit.groups);return Boolean(hit)});
  if(ok)return r.destination.replace(/:(\w+)/g,(all,k)=>values[k]??all);
 }
 return null;
}
const languages={en:undefined,tr:'tr-TR,tr;q=0.9,en;q=0.8',de:'de-DE,de;q=0.9'};
test('every former dungeon, raid and class address leads to its own page on the main site, in three languages',()=>{
 const addresses=['/dungeons','/class-journal',...Object.keys(names).map(s=>'/dungeons/'+s),...classPages];
 assert.equal(addresses.length,84);
 for(const [language,header] of Object.entries(languages)){
  const targets=addresses.map(a=>{const to=movedAddress(a,language);assert.ok(to?.startsWith(MAIN_SITE+'/'),a);assert.equal(follow(a,header),to,a+' '+language);return to});
  assert.equal(new Set(targets).size,addresses.length);
 }
 assert.equal(movedAddress('/dungeons/hyjal-summit','tr'),MAIN_SITE+'/oyun/hub/world-of-warcraft-forever/raid/hyjal-summit');
 assert.equal(movedAddress('/dungeons/sm-library?tab=bosses','de'),MAIN_SITE+'/de/spiele/hub/world-of-warcraft-forever/dungeon/sm-library');
 assert.equal(movedAddress('/classes/druid/feral-cat'),MAIN_SITE+'/en/games/hub/world-of-warcraft-forever/class/druid/feral-cat');
 assert.equal(movedAddress("/dungeons?instance=Zul'Farrak"),MAIN_SITE+'/en/games/hub/world-of-warcraft-forever/dungeon/zulfarrak');
});
test('single records stay on Everpath and other pages never move',()=>{
 for(const [from,to] of [['/dungeons?npc=5','/npcs/5'],['/dungeons?item=19019&name=x','/items/19019'],['/dungeons?quest=42','/quests/42']]){assert.equal(recordAddress(from),to);assert.equal(follow(from),to);assert.equal(movedAddress(from),null)}
 for(const path of ['/','/atlas','/professions','/mounts','/auction','/story','/workshop','/items/1','/dungeons/nowhere','/classes/monk']){assert.equal(movedAddress(path),null,path)}
 for(const path of ['/','/atlas','/workshop','/items/1','/dungeons/nowhere'])assert.equal(follow(path),null,path);
});
test('vercel.json holds the redirects this file describes, all permanent',()=>{
 assert.deepEqual(config.redirects,movedRedirects());assert.ok(config.redirects.every(r=>r.permanent));
 assert.ok(!config.rewrites.some(r=>/^\/(?:dungeons|classes|class-journal)/.test(r.source)));
});
test('a wing never lists the bosses of another',()=>{
 for(const d of dungeonTactics){const listed=d.wings.flatMap(w=>wingBosses(w.slug).map(b=>b.boss));assert.deepEqual(d.bosses.map(b=>b.boss).filter(b=>!listed.includes(b)),[],d.slug)}
});
