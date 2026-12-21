// Resumable registry-driven media import; no overwrites.
import {createHash} from 'node:crypto';
const origin='https://sabqnocmojsvqchufplj.supabase.co';
const key=process.env.SUPABASE_SECRET_KEY;
const reference=process.env.EVERPATH_MEDIA_PERMISSION_REFERENCE?.trim();
const limit=Math.min(20,Math.max(1,Math.floor(Number(process.env.EVERPATH_MEDIA_BATCH_SIZE)||10)));
if(!process.argv.includes('--apply')){console.log(JSON.stringify({mode:'dry-run',limit}));process.exit(0);}
if(!key||!reference)throw Error('Server secret and documented artwork permission required');
const auth={apikey:key};if(key.startsWith('eyJ'))auth.Authorization='Bearer '+key;
async function rpc(name,args){
 const r=await fetch(origin+'/rest/v1/rpc/'+name,{method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify(args),redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('Supabase '+name+' HTTP '+r.status);
 const t=await r.text();return t.trim()?JSON.parse(t):null;
}
async function imageBytes(r){
 if(!r.ok)throw Error('Image HTTP '+r.status);
 if(!/^image\/webp(?:;|$)/i.test(r.headers.get('content-type')||''))throw Error('Unexpected MIME');
 const reader=r.body.getReader(),chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>262144){await reader.cancel();throw Error('Size limit');}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
 const bytes=Buffer.concat(chunks);
 if(bytes.length<12||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid WebP');
 return bytes;
}
const hash=b=>createHash('sha256').update(b).digest('hex');
const rows=await rpc('everpath_media_queue',{p_limit:limit});
if(!Array.isArray(rows)||rows.length>limit)throw Error('Invalid queue');
const results=[];
for(const row of rows){
 const match=typeof row.source_url==='string'&&row.source_url.match(/^https:\/\/foreverdb\.net\/icons\/(\d+\.webp)$/);
 try{
  if(!match||row.storage_path!=='icons/foreverdb/'+match[1])throw Error('Invalid registry path');
  const path='everpath-media/'+row.storage_path;
  const target=origin+'/storage/v1/object/public/'+path;
  console.error('Checking '+match[1]);
  const bytes=await imageBytes(await fetch(row.source_url,{redirect:'error',signal:AbortSignal.timeout(15000)}));
  const sha=hash(bytes);
  const existing=await fetch(target,{redirect:'error',signal:AbortSignal.timeout(15000)});
  let actual;
  if(existing.ok){actual=await imageBytes(existing);}
  else{
   if(![400,404].includes(existing.status))throw Error('CDN HTTP '+existing.status);
   const upload=await fetch(origin+'/storage/v1/object/'+path,{method:'POST',headers:{...auth,'Content-Type':'image/webp','Cache-Control':'3600','x-upsert':'false'},body:bytes,redirect:'error',signal:AbortSignal.timeout(15000)});
   if(!upload.ok)throw Error('Upload HTTP '+upload.status);
   actual=await imageBytes(await fetch(target+'?verify='+sha,{redirect:'error',signal:AbortSignal.timeout(15000)}));
  }
  if(hash(actual)!==sha)throw Error('CDN hash mismatch');
  await rpc('everpath_confirm_media',{p_url:row.source_url,p_size:bytes.length,p_sha:sha,p_reference:reference});
  results.push({file:match[1],status:'verified',size:bytes.length,sha256:sha});
  console.error('Verified '+match[1]+' ('+results.length+'/'+rows.length+')');
 }catch(e){results.push({file:match?.[1]??'invalid',status:'error',error:String(e.message).slice(0,200)});break;}
 await new Promise(r=>setTimeout(r,1000));
}
console.log(JSON.stringify({requested:rows.length,results},null,2));
if(results.some(r=>r.status==='error'))process.exitCode=1;
