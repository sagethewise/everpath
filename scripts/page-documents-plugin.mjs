import {escape} from './guide-html.mjs';
import {movedAddress} from '../src/lib/main-site.mjs';
import {SITE,fullTitle,pageMeta,privatePages} from '../src/lib/page-meta.mjs';
const setContent=(html,attribute,value)=>html.replace(new RegExp(`(<meta ${attribute} content=")[^"]*`),(_,start)=>start+escape(value));
const links=Object.entries(pageMeta).filter(([path])=>path!=='/'&&!privatePages.includes(path)).map(([path,{en}])=>`<li><a href="${path}">${escape(en[0])}</a></li>`).join('');
const readOnMainSite=[['/dungeons','Dungeons and raids'],['/class-journal','Classes']].map(([path,name])=>`<li><a href="${movedAddress(path)}">${name}</a></li>`).join('');
/** Turns the home document into one for another page. Without a path it is the shared document for detail pages. */
export function pageDocument(home,path){
 const meta=path?pageMeta[path].en:null,indexed=Boolean(path)&&!privatePages.includes(path);
 const title=meta?fullTitle(meta[0]):'Everpath';
 let html=home.replace(/<title>[^<]*<\/title>/,`<title>${escape(title)}</title>`)
  .replace(/<link rel="canonical"[^>]*>/,indexed?`<link rel="canonical" href="${SITE+path}"/>`:'')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,'')
  .replace(/<main class="ep-home">[\s\S]*?<\/main>/,`<main class="page-body"><h1>${escape(meta?meta[0]:'Everpath')}</h1>${meta?`<p>${escape(meta[1])}</p><ul>${links}${readOnMainSite}</ul>`:''}</main>`);
 for(const attribute of ['property="og:title"','name="twitter:title"'])html=setContent(html,attribute,title);
 if(meta)for(const attribute of ['name="description"','property="og:description"','name="twitter:description"'])html=setContent(html,attribute,meta[1]);
 if(path)html=setContent(html,'property="og:url"',SITE+path);
 return indexed?html:setContent(html,'name="robots"','noindex, follow');
}
export function pageDocumentsPlugin(){
 return {name:'everpath-page-documents',apply:'build',enforce:'post',generateBundle:{order:'post',handler(_,bundle){
  const home=String(bundle['index.html'].source);
  this.emitFile({type:'asset',fileName:'app.html',source:pageDocument(home,null)});
  for(const path of Object.keys(pageMeta))if(path!=='/')this.emitFile({type:'asset',fileName:path.slice(1)+'.html',source:pageDocument(home,path)});
 }}};
}
