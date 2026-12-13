// Manual trusted-session importer. No writes without --apply; no account secrets in logs.
import {createQuestArchive,createQuestSource} from './quest-archive.mjs';
import {setTimeout as sleep} from 'node:timers/promises';
const args=new Set(process.argv.slice(2)),mode=args.has('--details')?'details':'catalog',apply=args.has('--apply');
const cap=Math.min(100,Math.max(1,Math.floor(Number(process.env.EVERPATH_QUEST_BATCH_SIZE)||20)));
if(!apply){console.log(JSON.stringify({mode:'dry-run',phase:mode,maxRequests:cap,minIntervalMs:3200}));process.exit(0)}
const db=createQuestArchive(),source=createQuestSource();
if(!db.configured||!process.env.FOREVERDB_API_KEY)throw Error('Set SUPABASE_SECRET_KEY, NEXT_PUBLIC_SUPABASE_URL and FOREVERDB_API_KEY in a trusted session');
let requests=0,stored=0,deferred=0,lastCall=0,failures=0;const pause=async()=>{await sleep(Math.max(0,3200-(Date.now()-lastCall)));lastCall=Date.now();requests++};
try{
 if(mode==='catalog'){
  const progress=await db.rpc('everpath_quest_catalog_progress'),pages=progress.pages??[];
  const last=pages.find(p=>p.count<100||(p.total!==null&&p.offset+p.count>=p.total));
  const covered=new Set(pages.map(p=>p.offset));let offset=0;while(covered.has(offset))offset+=100;
  if(last&&offset>last.offset&&!args.has('--refresh')){console.log(JSON.stringify({mode,status:'catalog-pages-already-covered',indexed:progress.indexed,providerTotal:last.total}));process.exit(0)}
  if(args.has('--refresh'))offset=0;
  while(requests<cap){await pause();const p=await source.page(offset);await db.rpc('everpath_stage_quest_catalog',{p_offset:p.offset,p_total:p.total,p_build:p.meta.build,p_rows:p.rows,p_meta:p.meta});stored+=p.rows.length;console.log('Catalog offset '+offset+' saved: '+p.rows.length);if(p.terminal)break;offset+=100}
 }else{
  const queue=await db.rpc('everpath_quest_queue',{p_limit:cap});if(!Array.isArray(queue)||queue.length>cap)throw Error('Invalid quest queue');
  for(const row of queue){const id=Number(row.quest_id);await pause();try{const d=await source.detail(id);await db.rpc('everpath_stage_quest_detail',{p_id:id,p_detail:d.detail,p_raw:d.raw,p_meta:d.meta,p_build:d.meta.build});stored++;failures=0;console.log('Quest '+id+' saved')}catch(e){if([404,500,502,503,504].includes(e.http)){await db.rpc('everpath_defer_quest',{p_id:id,p_http:e.http});deferred++;if(e.http!==404&&++failures>=2)break;continue}throw e}}
 }
 console.log(JSON.stringify({mode,requests,stored,deferred,progress:await db.rpc('everpath_quest_catalog_progress')}));
}catch(e){console.error(JSON.stringify({mode,requests,stored,deferred,error:String(e.message).slice(0,160)}));process.exitCode=1}
