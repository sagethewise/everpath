import catalogue from '../src/data/forever-instance-catalog.json' with {type:'json'};
import wings from '../src/data/instance-wings.json' with {type:'json'};
import {dungeonMeta,dungeonName} from '../src/lib/dungeon-path.mjs';
import {classMeta,classPages,classRoute} from '../src/lib/class-path.mjs';
import {classHtml,classIndexHtml,escape,tacticsHtml} from './guide-html.mjs';
import {SITE,fullTitle,pageMeta,privatePages} from '../src/lib/page-meta.mjs';
const setContent=(html,attribute,value)=>html.replace(new RegExp(`(<meta ${attribute} content=")[^"]*`),(_,start)=>start+escape(value));
const links=Object.entries(pageMeta).filter(([path])=>path!=='/'&&!privatePages.includes(path)).map(([path,{en}])=>`<li><a href="${path}">${escape(en[0])}</a></li>`).join('');
const parents=[...new Set(wings.map(w=>w.parentSlug))].filter(dungeonName);
export const dungeonPages=[...catalogue.instances.map(i=>i.slug),...parents].map(slug=>'/dungeons/'+slug);
const list=rows=>`<ul>${rows.map(slug=>`<li><a href="/dungeons/${slug}">${escape(dungeonName(slug))}</a></li>`).join('')}</ul>`;
/** What the page can say about a dungeon before scripts run. */
function dungeonBody(slug){
 const own=catalogue.instances.find(i=>i.slug===slug),places=own?[own]:catalogue.instances.filter(i=>i.parentSlug===slug),first=places[0],entrance=own?.entrances?.[0];
 const levels=places.flatMap(i=>[i.minLevel,i.maxLevel]).filter(Number.isFinite),low=Math.min(...levels),high=Math.max(...levels);
 const facts=[['Type',first.kind==='raid'?'Raid':'Dungeon'],['Zone',first.zone],['Level',levels.length&&(low===high?low:low+'–'+high)],['Players',first.capacity],['Entrance',entrance&&`${entrance.zone} ${entrance.x}, ${entrance.y}`]];
 const near=own?catalogue.instances.filter(i=>i!==own&&(i.zone===own.zone||own.parentSlug&&i.parentSlug===own.parentSlug)).map(i=>i.slug):places.map(i=>i.slug);
 return `<dl>${facts.filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${escape(String(v))}</dd></div>`).join('')}</dl>${tacticsHtml(slug)}${near.length?`<h2>${own?'Nearby and related':'Wings'}</h2>${list(near)}`:''}<p><a href="/dungeons">All dungeons and raids</a></p>`;
}
/** Turns the home document into one for another page. Without a path it is the shared document for detail pages. */
export function pageDocument(home,path){
 const dungeon=path?.startsWith('/dungeons/')?path.slice(10):null,guide=path?classRoute(path):null,meta=guide?classMeta(guide).en:dungeon?dungeonMeta(dungeonName(dungeon)).en:path?pageMeta[path].en:null,indexed=Boolean(path)&&!privatePages.includes(path);
 const title=meta?fullTitle(meta[0]):'Everpath';
 let html=home.replace(/<title>[^<]*<\/title>/,`<title>${escape(title)}</title>`)
  .replace(/<link rel="canonical"[^>]*>/,indexed?`<link rel="canonical" href="${SITE+path}"/>`:'')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,'')
  .replace(/<main class="ep-home">[\s\S]*?<\/main>/,`<main class="page-body"><h1>${escape(meta?meta[0]:'Everpath')}</h1>${meta?`<p>${escape(meta[1])}</p>${guide?classHtml(guide):dungeon?dungeonBody(dungeon):`<ul>${links}</ul>${path==='/dungeons'?list(catalogue.instances.map(i=>i.slug)):path==='/class-journal'?classIndexHtml():''}`}`:''}</main>`);
 for(const attribute of ['property="og:title"','name="twitter:title"'])html=setContent(html,attribute,title);
 if(meta)for(const attribute of ['name="description"','property="og:description"','name="twitter:description"'])html=setContent(html,attribute,meta[1]);
 if(path)html=setContent(html,'property="og:url"',SITE+path);
 return indexed?html:setContent(html,'name="robots"','noindex, follow');
}
export function pageDocumentsPlugin(){
 return {name:'everpath-page-documents',apply:'build',enforce:'post',generateBundle:{order:'post',handler(_,bundle){
  const home=String(bundle['index.html'].source);
  this.emitFile({type:'asset',fileName:'app.html',source:pageDocument(home,null)});
  for(const path of [...Object.keys(pageMeta),...dungeonPages,...classPages])if(path!=='/')this.emitFile({type:'asset',fileName:path.slice(1)+'.html',source:pageDocument(home,path)});
 }}};
}
