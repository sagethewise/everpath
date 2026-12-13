/** Offline parser for a voluntarily supplied MediaWiki revision JSON response.
 * Does not make network requests or publish records. Unknown fields stay null.
 */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const TITLE='Druid abilities (Forever)';
const trees=['Balance','Feral Combat','Restoration'];
const clean=s=>s.trim();
function link(s){
 const m=clean(s).match(/^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]$/);
 if(!m)throw Error('Unexpected link: '+s);
 const target=m[1],base=target.split('#')[0];
 return {name:m[2]??base.replace(/ \([^()]+\)$/,''),wikiTarget:target};
}
function integer(s,min,max){if(!/^\d+$/.test(clean(s)))throw Error('Invalid integer: '+s);const n=Number(s);if(n<min||n>max)throw Error('Out of range: '+s);return n}
function source(s){
 const v=clean(s);
 if(v==='Default'||v==='Trainer')return {kind:v.toLowerCase(),quests:[]};
 const quests=v.split(/<br\s*\/?\s*>/i).map(link);
 return {kind:'quest-or-item-reference',quests};
}
export function parseDruidRevision(input){
 const pages=input?.query?.pages;
 if(!Array.isArray(pages)||pages.length!==1)throw Error('Expected exactly one page');
 const page=pages[0],rev=page.revisions?.[0],slot=rev?.slots?.main;
 if(page.title!==TITLE||page.ns!==0||!Number.isSafeInteger(rev?.revid)||rev.revid<1||slot?.contentmodel!=='wikitext'||typeof slot.content!=='string')throw Error('Invalid Forever revision');
 const text=slot.content,abilities=[],talents=[],seen=new Set();
 for(const section of ['Abilities','Talents']){
  const block=text.match(new RegExp('^=='+section+'==\\s*\\n([\\s\\S]*?)(?=^==|$'+'(?![\\s\\S]))','m'))?.[1];
  if(!block)throw Error('Missing section '+section);
  const tables=[...block.matchAll(/^\{\|[^\n]*\n([\s\S]*?)^\|\}/gm)];
  if(tables.length!==3)throw Error('Expected three '+section+' tables');
  for(const table of tables){
   const tree=table[1].match(/^\|\+\s*\{\{SpecIcon\|[^}]+\}\}\s*(.+)$/m)?.[1]?.trim();
   if(!trees.includes(tree)||seen.has(section+':'+tree))throw Error('Unexpected or duplicate tree '+tree);
   seen.add(section+':'+tree);
   const expected=section==='Abilities'?'! Ability !! Level !! Source':'! Tier !! Talent !! Ranks !! Requirement';
   if(!table[1].split('\n').some(l=>l.trim()===expected))throw Error('Unexpected table headers');
   let tier=0,remaining=0;
   const rows=table[1].split(/^\|-.*$/m).slice(1);
   for(let row of rows){
    row=row.trim();if(!row)continue;
    let lines=row.split('\n').map(clean).filter(Boolean);
    if(section==='Talents'&&/^\|\s*rowspan=/.test(lines[0])){
     if(remaining!==0)throw Error('Incomplete rowspan');
     const m=lines.shift().match(/^\|\s*rowspan="(\d+)"\s*\|\s*(\d+)$/);
     if(!m)throw Error('Unexpected tier markup');
     remaining=integer(m[1],1,20);const next=integer(m[2],1,7);if(next!==tier+1)throw Error('Nonsequential tier');tier=next;
    }
    if(lines.length!==1||!lines[0].startsWith('|'))throw Error('Unexpected row structure');
    const fields=lines[0].slice(1).split('||').map(clean);
    if(fields.length!==3)throw Error('Unexpected cell count');
    const item=link(fields[0]);
    if(section==='Abilities')abilities.push({...item,tree,level:integer(fields[1],1,60),learning:source(fields[2]),spellId:null});
    else{
     if(!tier||remaining<1)throw Error('Missing tier rowspan');
     remaining--;
     talents.push({...item,tree,tier,maxRank:integer(fields[1],1,5),prerequisiteName:fields[2]||null,prerequisiteRank:null,column:null,spellId:null,description:null});
    }
   }
   if(section==='Talents'&&(remaining!==0||tier!==7))throw Error('Incomplete talent tree');
  }
 }
 for(const t of talents)if(t.prerequisiteName){const matches=talents.filter(x=>x.tree===t.tree&&x.name===t.prerequisiteName&&x.tier<t.tier);if(matches.length!==1)throw Error('Unresolved prerequisite: '+t.prerequisiteName)}
 for(const list of [abilities,talents])if(new Set(list.map(x=>x.tree+':'+x.wikiTarget)).size!==list.length)throw Error('Duplicate records');
 return {schemaVersion:1,gameVersion:'forever',class:'druid',status:'staged-unverified',publishable:false,source:{title:TITLE,pageId:page.pageid,revisionId:rev.revid,revisionTimestamp:rev.timestamp,url:'https://warcraft.wiki.gg/wiki/Special:PermanentLink/'+rev.revid,attribution:'Warcraft Wiki contributors',license:'CC-BY-SA-4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',changes:'Extracted and normalized ability and talent tables; names retain linked target identity.'},abilities,talents,counts:{abilities:abilities.length,talents:talents.length}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const file=process.argv[2];if(!file)throw Error('Supply a saved revision JSON file');
 const result=parseDruidRevision(JSON.parse(await readFile(file,'utf8')));
 await mkdir('imports/wiki-pilot',{recursive:true});
 await writeFile('imports/wiki-pilot/druid-staged.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({status:result.status,source:result.source,counts:result.counts,publishable:false},null,2));
}
