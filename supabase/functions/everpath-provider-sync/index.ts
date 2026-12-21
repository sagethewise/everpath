// Bounded archive of documented ForeverDB public game-data endpoints. No account metadata is retained.
const DB="https://sabqnocmojsvqchufplj.supabase.co";
const base="https://api.foreverdb.net/api/v1/";
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const reply=(x:unknown,status=200)=>Response.json(x,{status,headers:{"Cache-Control":"no-store"}});
const single=new Set(["meta","poisons","disenchant","classes","professions","battlegrounds","merchants-favor","bis","endgame"]);
const roots=new Set(["items","spells","creatures","vendors","dungeons","zones","itemsets","changes-seen","builds","buffs-nerfs","articles","posts"]);
const professions=new Set(["alchemy","blacksmithing","enchanting","engineering","leatherworking","tailoring","herbalism","mining","skinning","cooking","first-aid","fishing"]);
const classes=new Set(["druid","hunter","mage","paladin","priest","rogue","shaman","warlock","warrior"]);
const numeric=new Set(["items","spells","creatures","vendors","dungeons","itemsets"]);
const fields:Record<string,string[]>={items:["items"],spells:["spells"],creatures:["creatures"],vendors:["vendors"],dungeons:["dungeons","instances"],zones:["zones","maps"],itemsets:["itemsets","sets"],"changes-seen":["changes","records"],builds:["builds"],"buffs-nerfs":["changes","buffsNerfs","records"],articles:["articles"],posts:["posts"],professions:["recipes"]};
const num=(v:any)=>Number.isSafeInteger(v)&&v>=0?v:null;
const ident=(v:any)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>0?String(v):typeof v==="string"&&/^[1-9]\d{0,10}$/.test(v)?v:null;
const slug=(v:any)=>typeof v==="string"&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(v)?v:null;
const buildId=(v:any)=>typeof v==="string"&&/^\d+\.\d+\.\d+\.\d+$/.test(v)?v:null;
const name=(v:any)=>typeof v?.name==="string"?v.name:typeof v?.title==="string"?v.title:null;
class Stop extends Error{constructor(public status:string,public wait:number,message:string){super(message)}}
function validate(j:any){
 const [root,key,...rest]=j.path.split("/");if(rest.length)throw Error("Invalid path");
 if(!key){if(!single.has(root)&&!roots.has(root))throw Error("Invalid root")}
 else if(!(numeric.has(root)&&ident(key)||root==="classes"&&classes.has(key)||root==="professions"&&professions.has(key)||root==="gathering"&&["herbalism","mining","skinning","fishing"].includes(key)||root==="builds"&&buildId(key)||["bis","articles"].includes(root)&&slug(key)))throw Error("Invalid child path");
 const params=j.params??{};for(const [k,v] of Object.entries(params)){
  if(k==="limit"&&v===100||k==="offset"&&Number.isSafeInteger(v)&&Number(v)>=0&&Number(v)<=10000000||k==="full"&&root==="vendors"&&v===true||k==="loot"&&root==="dungeons"&&v==="full"||k==="zone"&&["gathering","vendors","creatures"].includes(root)&&(ident(v)||typeof v==="string"&&v.length<=90&&/^[A-Za-z0-9][A-Za-z0-9 .’\'-]*$/.test(v))||k==="type"&&root==="builds"&&["ability","talent","spell","item","set"].includes(String(v))||k==="mode"&&root==="bis"&&["pve","pvp"].includes(String(v))||k==="side"&&root==="bis"&&["a","h"].includes(String(v))||k==="easy"&&root==="bis"&&v===1||k==="level"&&root==="bis"&&Number.isInteger(v)&&Number(v)>=1&&Number(v)<=60)continue;
  throw Error("Invalid archive parameter")
 }
}
function expansion(j:any,raw:any){
 const root=j.path.split("/")[0],key=j.path.split("/")[1],data=raw.data,meta=raw.meta??{},children:any[]=[],entities:any[]=[];
 let coverage="source-record",rows:any[]|null=null;
 const add=(path:string,params:any,family:string,mode:string,priority:number)=>children.push({path,params,family,mode,priority});
 const rowArray=(keys:string[])=>Array.isArray(data)?data:keys.map(k=>data?.[k]).find(Array.isArray)??null;
 const index=(domain:string,k:string,n:string|null,i:number,detailPath?:string,detailParams:any={})=>entities.push({domain,key:k,name:n,ordinal:i,detailPath,detailParams});
 if(j.mode==="list"||j.mode==="page"){
  rows=rowArray(root==="builds"&&key?["changes","records","entries","items"]:fields[root]??[]);
  if(!rows){coverage="schema-unverified";return {children,entities,coverage,rowCount:null}}
  const offset=Number(j.params.offset??0),returnedOffset=num(meta.offset),total=num(meta.total),next=num(meta.nextOffset);
  if(returnedOffset!==null&&returnedOffset!==offset||rows.length>100){coverage="pagination-mismatch";return {children,entities,coverage,rowCount:rows.length}}
  // No silent inference from missing pagination, stop only on terminal page or explicit source metadata.
  if(meta.hasMore===true&&rows.length===0){coverage="pagination-mismatch";return {children,entities,coverage,rowCount:rows.length}}
  const more=meta.hasMore===true||next!==null&&next>offset||total!==null&&offset+rows.length<total||total===null&&rows.length===100&&meta.hasMore!==false;
  if(more){if(!rows.length){coverage="pagination-mismatch";return {children,entities,coverage,rowCount:0}}add(j.path,{...j.params,offset:next!==null&&next>offset?next:offset+rows.length},j.family,j.mode,j.priority)}
  coverage=more?"page-saved":"terminal-page";
  for(let i=0;i<rows.length;i++){const v=rows[i];if(!v||typeof v!=="object")continue;
   if(numeric.has(root)&&!key&&!j.params.zone){
    const k=ident(v.id??v.itemId??v.spellId??v.creatureId??v.npcId??v.mapId??v.setId);
    if(!k){coverage="identity-unverified";continue}
    const path=root+"/"+k,params=root==="dungeons"?{loot:"full"}:{};
    const priority=({items:80,spells:85,creatures:75,vendors:60,dungeons:5,itemsets:20} as Record<string,number>)[root];
    add(path,params,root+"/{id}","detail",priority);index(root,k,name(v),i,path,params);
   }else if(root==="zones"&&!key){
    const k=ident(v.id??v.uiMapId??v.mapId);if(!k){coverage="identity-unverified";continue}
    index("zones",k,name(v),i);add("gathering/skinning",{zone:k},"gathering/{slug}","single",15);
   }else if(root==="builds"&&!key){
    const k=buildId(v.build??v.version??v.id);if(!k){coverage="identity-unverified";continue}
    index("builds",k,name(v)??k,i);for(const type of ["ability","talent","spell","item","set"])add("builds/"+k,{type,limit:100,offset:0},"builds/{build}","page",25);
   }else if(root==="articles"&&!key){
    const k=slug(v.slug);if(!k){coverage="identity-unverified";continue}add("articles/"+k,{},"articles/{slug}","detail",70);index("articles",k,name(v),i,"articles/"+k,{});
   }else if(root==="professions"&&key){
    const k=ident(v.spellId??v.id);if(k)index("recipes",key+":"+k,name(v),i);else coverage="identity-unverified";
   }
  }
 }
 if(root==="bis"&&!key){
  const list=Array.isArray(data)?data:Array.isArray(data?.specs)?data.specs:Array.isArray(data?.classes)?data.classes.flatMap((c:any)=>Array.isArray(c.specs)?c.specs:[]):null;
  if(!list)coverage="schema-unverified";
  else{
   const all=list.flatMap((v:any)=>Array.isArray(v?.specs)?v.specs:[v]);let found=0;
   for(const v of all){const k=slug(v.id??v.specId??v.slug);if(!k){coverage="identity-unverified";continue}found++;index("bis",k,name(v),found-1,"bis/"+k,{});
    add("bis/"+k,{},"bis/{spec}","detail",22);
    for(const mode of ["pve","pvp"])for(const side of [null,"a","h"])for(const easy of [false,true])add("bis/"+k,{mode,...(side?{side}:{}),...(easy?{easy:1}:{})},"bis/{spec}","detail",23);
   }
  }
 }
 if(j.mode==="detail"&&numeric.has(root)&&key){const v=data?.id??data?.itemId??data?.spellId??data?.creatureId??data?.npcId??data?.mapId??data?.setId;if(v!==undefined&&ident(v)!==key)throw Error("Detail identity mismatch");if(v===undefined)coverage="identity-unverified"}
 return {children,entities,coverage,rowCount:rows?.length??null}
}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return reply({error:"method"},405);
 const token=req.headers.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];if(!token)return reply({error:"unauthorized"},401);
 const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!key)return reply({error:"not-configured"},503);
 const headers={apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"};
 async function rpc(fn:string,body:Record<string,unknown>={}){const r=await fetch(DB+"/rest/v1/rpc/"+fn,{method:"POST",headers,body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error("Archive RPC "+fn+" HTTP "+r.status);const t=await r.text();return t.trim()?JSON.parse(t):null}
 let claim;try{claim=await rpc("everpath_provider_sync_claim",{p_token:token})}catch{return reply({error:"claim-unavailable"},503)}
 if(!claim||typeof claim.providerKey!=="string")return reply({error:"invalid-lease"},401);
 const started=Date.now();let last=0,requests=0,saved=0,deferred=0,issues=0;let status="running",wait=0,error:string|null=null;const completed:string[]=[];
 const reset=()=>Math.max(60,Math.ceil((Date.parse(new Date().toISOString().slice(0,10)+"T00:00:00Z")+86400000-Date.now())/1000));
 try{
  while(requests<16&&Date.now()-started<55000){
   const next=await rpc("everpath_provider_sync_next",{p_token:token}),j=next.job;
   if(!j){status=next.pending>0?"retry-wait":next.deferred>0?"completed-with-deferred":"completed";wait=next.pending>0?300:0;break}
   validate(j);
   await sleep(Math.max(0,3200-(Date.now()-last)));if(Date.now()-started>55000)break;
   const permit=await rpc("everpath_provider_sync_reserve",{p_token:token});if(!permit.allowed)throw new Stop(permit.reason==="capacity"?"capacity-wait":permit.reason==="quota"?"quota-wait":"retry-wait",permit.reason==="capacity"?3600:permit.reason==="quota"?reset():300,"Safety limit: "+permit.reason);
   requests++;last=Date.now();
   const url=new URL(base+j.path);for(const [k,v] of Object.entries(j.params??{}))url.searchParams.set(k,String(v));
   try{
    const r=await fetch(url,{headers:{"X-API-Key":claim.providerKey,Accept:"application/json","User-Agent":"Everpath/2.12 (+https://everpath.zindangunlukleri.com)"},redirect:"error",signal:AbortSignal.timeout(25000)});
    if(r.status===402)throw new Stop("quota-wait",reset(),"Provider daily quota");
    if(r.status===429){const h=r.headers.get("Retry-After"),n=h?Number(h):NaN;throw new Stop("quota-wait",Math.max(120,Math.min(86400,Number.isFinite(n)?n:Math.ceil((Date.parse(h??"")-Date.now())/1000)||120)),"Provider rate limit")}
    if([401,403].includes(r.status))throw new Stop("failed",0,"Provider access HTTP "+r.status);
    if(!r.ok){await rpc("everpath_provider_sync_defer",{p_token:token,p_job:j.id,p_http:r.status,p_error:"Provider HTTP "+r.status});deferred++;if(r.status>=500)throw new Stop("retry-wait",300,"Provider temporary error");continue}
    const raw=await r.json();if(!raw.data||typeof raw.data!=="object")throw Error("Invalid provider data");
    const e=expansion(j,raw),build=typeof raw.meta?.build==="string"?raw.meta.build:typeof raw.data?.build==="string"?raw.data.build:null;
    const meta={provider:"ForeverDB",sourceUrl:"https://foreverdb.net",attribution:"Data from ForeverDB.net",attributionRequired:raw.meta?.attributionRequired??null,build,coverageStatus:e.coverage,rowCount:e.rowCount,pagination:Object.fromEntries(["total","offset","limit","nextOffset","hasMore","counts"].filter(k=>raw.meta?.[k]!==undefined).map(k=>[k,raw.meta[k]])),licenseNotice:"Retain source licences and evidence labels; private staging, redistribution review required."};
    const ok=await rpc("everpath_provider_sync_stage",{p_token:token,p_job:j.id,p_payload:raw.data,p_meta:meta,p_build:build,p_children:e.children,p_entities:e.entities});
    if(!ok)throw Error("Archive stage conflict");saved++;completed.push(j.path);if(["schema-unverified","identity-unverified","pagination-mismatch"].includes(e.coverage))issues++;
   }catch(e){
    if(e instanceof Stop)throw e;
    const message=e instanceof Error?e.message:"";
    const safe=/^Archive RPC [a-z_]+ HTTP \d{3}$/.test(message)||["Detail identity mismatch","Invalid provider data","Archive stage conflict"].includes(message)?message:e instanceof DOMException&&e.name==="TimeoutError"?"Provider timeout":"Source or archive response error";
    await rpc("everpath_provider_sync_defer",{p_token:token,p_job:j.id,p_http:null,p_error:safe});deferred++;throw new Stop("retry-wait",300,safe)
   }
  }
 }catch(e){if(e instanceof Stop){status=e.status;wait=e.wait;error=e.message}else{status="retry-wait";wait=300;error="Worker validation or database error"}}
 const batch={requests,saved,deferred,schemaIssues:issues,paths:completed};
 try{await rpc("everpath_provider_sync_finish",{p_token:token,p_status:status,p_wait:wait,p_batch:batch,p_error:error})}catch{return reply({error:"finish-unavailable"},503)}
 return reply({status,...batch});
});