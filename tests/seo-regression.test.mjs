import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {pageMeta,privatePages} from '../src/lib/page-meta.mjs';
import {classPages} from '../src/lib/class-path.mjs';
import {wingBosses} from '../scripts/guide-html.mjs';
import {dungeonTactics} from '../src/data/dungeon-tactics.ts';
import {dungeonPages,pageDocument} from '../scripts/page-documents-plugin.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const exists=p=>existsSync(new URL('../'+p,import.meta.url));
const base='https://everpath.zindangunlukleri.com';
const languages=['tr','en','de'];
const topics=['atlas','professions','mounts','auction','story'];
const sitemap=read('public/sitemap.xml');
const config=JSON.parse(read('vercel.json'));
const blocks=[...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m=>m[1]);
const locs=blocks.map(b=>b.match(/<loc>([^<]+)<\/loc>/)?.[1]);
function attrs(tag){return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(m=>[m[1],m[2]]))}
function links(html){return [...html.matchAll(/<link\b[^>]*>/gi)].map(m=>attrs(m[0]))}
function metas(html){return [...html.matchAll(/<meta\b[^>]*>/gi)].map(m=>attrs(m[0]))}
const pages=Object.keys(pageMeta).filter(p=>!privatePages.includes(p));
const expected=[...pages.map(p=>base+p),...dungeonPages.map(p=>base+p),...classPages.map(p=>base+p),...topics.flatMap(t=>languages.map(l=>base+'/'+l+'/'+t))];
test('sitemap lists exactly the canonical public routes without hashes or duplicates',()=>{
 assert.deepEqual([...locs].sort(),[...expected].sort());
 assert.equal(new Set(locs).size,locs.length);
 for(const url of locs){const u=new URL(url);assert.equal(u.origin,base);assert.equal(u.hash,'');assert.equal(u.search,'')}
 assert.match(sitemap,/xmlns:xhtml="http:\/\/www.w3.org\/1999\/xhtml"/);
});
test('robots permits public pages and points to the canonical sitemap',()=>{
 const robots=read('public/robots.txt');
 assert.match(robots,/^Allow: \/$/m);
 assert.match(robots,/^Disallow: \/api\/$/m);
 assert.match(robots,/^Disallow: \/__everpath\/$/m);
 assert.ok(robots.includes('Sitemap: '+base+'/sitemap.xml'));
});
for(const topic of topics)for(const lang of languages)test('SEO metadata and reciprocal alternates: '+lang+'/'+topic,()=>{
 const path='/'+lang+'/'+topic,url=base+path,html=read('public'+path+'.html'),ll=links(html),mm=metas(html);
 assert.equal(html.match(/<html\b[^>]*\blang="([^"]+)"/i)?.[1],lang);
 assert.deepEqual(ll.filter(a=>a.rel==='canonical').map(a=>a.href),[url]);
 assert.ok(html.match(/<title>[^<]+<\/title>/i));
 assert.equal([...html.matchAll(/<h1\b/gi)].length,1);
 assert.ok(mm.find(a=>a.name==='description')?.content);
 assert.equal(mm.find(a=>a.property==='og:url')?.content,url);
 assert.ok(!mm.some(a=>a.name==='robots'&&/noindex/i.test(a.content)));
 const expectedAlternates=Object.fromEntries([...languages,'x-default'].map(l=>[l,base+'/'+(l==='x-default'?'en':l)+'/'+topic]));
 const alternates=ll.filter(a=>a.rel==='alternate'&&a.hreflang);
 assert.equal(alternates.length,4);
 assert.deepEqual(Object.fromEntries(alternates.map(a=>[a.hreflang,a.href])),expectedAlternates);
 const block=blocks[locs.indexOf(url)];
 const xmlAlternates=[...block.matchAll(/<xhtml:link\b[^>]*>/g)].map(m=>attrs(m[0]));
 assert.equal(xmlAlternates.length,4);
 assert.deepEqual(Object.fromEntries(xmlAlternates.map(a=>[a.hreflang,a.href])),expectedAlternates);
 assert.ok(config.rewrites.some(r=>r.source===path&&r.destination===path+'.html'));
 assert.ok(html.includes('href="/'+topic+'?lang='+lang+'"'));
 assert.ok(html.includes('href="/?lang='+lang+'"'));
 for(const related of topics.filter(t=>t!==topic))assert.ok(html.includes('href="/'+lang+'/'+related+'"'),path+' missing '+related);
 const image=mm.find(a=>a.property==='og:image')?.content;
 assert.ok(image?.startsWith(base+'/'));assert.ok(exists('public'+new URL(image).pathname));
});
test('homepage canonical, social metadata and structured data are consistent',()=>{
 const html=read('index.html'),mm=metas(html);
 assert.deepEqual(links(html).filter(a=>a.rel==='canonical').map(a=>a.href),[base+'/']);
 assert.equal(mm.find(a=>a.property==='og:url')?.content,base+'/');
 const data=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
 assert.equal(data.url,base+'/');assert.equal(data['@type'],'WebApplication');
 assert.deepEqual([...data.inLanguage].sort(),[...languages].sort());
});

test('unknown paths are not rewritten to the homepage and have a non-indexable error document',()=>{
 assert.ok(!config.rewrites.some(r=>r.source==='/(.*)'&&r.destination==='/index.html'));
 assert.ok(config.rewrites.some(r=>r.source==='/__everpath/:path'&&r.destination==='/api/everpath?route=:path'));
 const html=read('public/404.html');
 assert.ok(metas(html).some(a=>a.name==='robots'&&/noindex/i.test(a.content)));
 assert.ok(!links(html).some(a=>a.rel==='canonical'));
 assert.ok(html.includes('href="/"'));
 assert.ok(!locs.includes(base+'/404.html'));
});

for(const topic of topics)for(const lang of languages)test('localized social metadata and WebPage schema: '+lang+'/'+topic,()=>{
 const locales={tr:'tr_TR',en:'en_GB',de:'de_DE'};
 const url=base+'/'+lang+'/'+topic,html=read('public/'+lang+'/'+topic+'.html'),mm=metas(html);
 const one=(key,value)=>{const found=mm.filter(a=>a.property===key||a.name===key);assert.equal(found.length,1,url+' '+key);assert.ok(found[0].content);if(value!==undefined)assert.equal(found[0].content,value);return found[0].content};
 one('og:type','website');one('og:site_name','Everpath');one('og:locale',locales[lang]);one('og:url',url);
 assert.deepEqual(mm.filter(a=>a.property==='og:locale:alternate').map(a=>a.content).sort(),languages.filter(l=>l!==lang).map(l=>locales[l]).sort());
 one('twitter:card','summary_large_image');one('twitter:title',one('og:title'));one('twitter:description',one('og:description',one('description')));one('twitter:image',one('og:image'));one('twitter:image:alt',one('og:image:alt'));
 const schemas=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];assert.equal(schemas.length,1);
 const data=JSON.parse(schemas[0][1]);assert.equal(data['@type'],'WebPage');assert.equal(data.url,url);assert.equal(data['@id'],url+'#webpage');assert.equal(data.inLanguage,lang);assert.equal(data.about['@id'],base+'/#application');assert.equal(data.isPartOf.url,base+'/');assert.equal(data.publisher.name,'Dungeon Diaries');
});

test('every main page has its own address, document, title and canonical',()=>{
 const home=read('index.html'),titles=new Set();
 for(const path of Object.keys(pageMeta)){
  if(path==='/')continue;
  assert.ok(config.rewrites.some(r=>r.source===path&&r.destination===path+'.html'),path);
  const html=pageDocument(home,path),mm=metas(html),listed=!privatePages.includes(path);
  titles.add(html.match(/<title>([^<]+)<\/title>/)[1]);
  assert.deepEqual(links(html).filter(a=>a.rel==='canonical').map(a=>a.href),listed?[base+path]:[]);
  assert.equal(mm.find(a=>a.property==='og:url').content,base+path);
  assert.equal(/noindex/.test(mm.find(a=>a.name==='robots').content),!listed);
  assert.equal([...html.matchAll(/<h1\b/gi)].length,1);
  for(const language of languages)for(const text of pageMeta[path][language])assert.ok(text);
 }
 assert.equal(titles.size,Object.keys(pageMeta).length-1);
});
test('detail pages are rendered by the server from a document that is noindex by default',()=>{
 const html=pageDocument(read('index.html'),null);
 assert.ok(config.rewrites.some(r=>r.source.startsWith('/:kind(items|quests|spells)/')&&r.destination==='/api/everpath?page=:kind&id=:id'));
 assert.ok(config.functions['api/everpath.mjs'].includeFiles.includes('dist/app.html'));
 assert.ok(metas(html).some(a=>a.name==='robots'&&/noindex/.test(a.content)));
 assert.ok(!links(html).some(a=>a.rel==='canonical'));
});
test('every dungeon and raid has its own address, title, canonical and text',()=>{
 const home=read('index.html'),titles=new Set();
 assert.ok(config.rewrites.some(r=>r.source==='/dungeons/:slug([a-z0-9-]+)'&&r.destination==='/dungeons/:slug.html'));
 for(const path of dungeonPages){
  const html=pageDocument(home,path);titles.add(html.match(/<title>([^<]+)<\/title>/)[1]);
  assert.match(path,/^\/dungeons\/[a-z0-9-]+$/);
  assert.deepEqual(links(html).filter(a=>a.rel==='canonical').map(a=>a.href),[base+path]);
  assert.doesNotMatch(html,/undefined|null|NaN|Infinity/);
 }
 assert.equal(titles.size,dungeonPages.length);
 const deadmines=pageDocument(home,'/dungeons/deadmines');
 assert.match(deadmines,/<h1>The Deadmines: /);assert.match(deadmines,/<dd>17–26<\/dd>/);
});
test('every class and specialization has its own address, and the guides are in the first HTML',()=>{
 const home=read('index.html'),titles=new Set();
 assert.equal(classPages.length,37);
 for(const [source,destination] of [['/classes/:name([a-z]+)','/classes/:name.html'],['/classes/:name([a-z]+)/:spec([a-z-]+)','/classes/:name/:spec.html']])assert.ok(config.rewrites.some(r=>r.source===source&&r.destination===destination));
 for(const path of classPages){
  const html=pageDocument(home,path);titles.add(html.match(/<title>([^<]+)<\/title>/)[1]);
  assert.deepEqual(links(html).filter(a=>a.rel==='canonical').map(a=>a.href),[base+path]);
  assert.doesNotMatch(html,/undefined|\bnull\b|NaN/);
  if(path.split('/').length===4){assert.match(html,/<h2>Rotation<\/h2>/);assert.match(html,/<h2>Stat priority<\/h2>/)}
 }
 assert.equal(titles.size,classPages.length);
});
test('dungeon pages carry their own tactics in the first HTML, and a wing never shows the bosses of another',()=>{
 const home=read('index.html'),page=slug=>pageDocument(home,'/dungeons/'+slug);
 for(const d of dungeonTactics){const listed=d.wings.flatMap(w=>wingBosses(w.slug).map(b=>b.boss));assert.deepEqual(d.bosses.map(b=>b.boss).filter(b=>!listed.includes(b)),[],d.slug)}
 assert.match(page('deadmines'),/<h3>Edwin VanCleef<\/h3>/);
 assert.match(page('sm-library'),/<h3>Arcanist Doan<\/h3>/);assert.doesNotMatch(page('sm-library'),/Herod/);
 assert.doesNotMatch(page('scarlet-monastery'),/<h3>/);
});
