// Run on a trusted machine, Node 20+. Pilot default: 5 spells.
import {createWorkshopClassService} from './workshop-class.mjs';
const url='https://sabqnocmojsvqchufplj.supabase.co';
const key=process.env.SUPABASE_SECRET_KEY;
const apply=process.argv.includes('--apply');
const limit=Math.min(20,Math.max(1,Math.floor(Number(process.env.EVERPATH_SPELL_BATCH_SIZE)||5)));
if(!apply){console.log(JSON.stringify({mode:'dry-run',limit,source:'ForeverDB spell detail',target:'forever.spell_discovery'}));process.exit(0);}
if(!key||!process.env.FOREVERDB_API_KEY)throw Error('Set SUPABASE_SECRET_KEY and FOREVERDB_API_KEY in this trusted session.');
const headers={apikey:key,'Content-Type':'application/json'};
if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
async function rpc(name,body){
 const res=await fetch(url+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error('Supabase '+name+' HTTP '+res.status);
 const raw=await res.text();return raw.trim()?JSON.parse(raw):null;
}
const queue=await rpc('everpath_spell_queue',{p_limit:limit});
if(!Array.isArray(queue)||queue.length>limit)throw Error('Invalid queue');
const spell=createWorkshopClassService();
const results=[];
for(const row of queue){
 const id=Number(row.spell_id);
 try{
  if(!Number.isSafeInteger(id)||id<1)throw Error('Invalid spell ID');
  let result;
  for(let attempt=0;attempt<3;attempt++){
   try{result=await spell({kind:'spell',id});break;}
   catch(e){
    if(attempt===2||!/^ForeverDB HTTP (500|502|503|504)$/.test(String(e.message)))throw e;
    const delay=15000*(attempt+1);
    console.error('Transient upstream error for spell '+id+'; retry in '+delay/1000+' seconds');
    await new Promise(r=>setTimeout(r,delay));
   }
  }
  const d=result.data;
  if(!d||Array.isArray(d)||typeof d!=='object'||!Object.keys(d).length)throw Error('Invalid spell data');
  const returned=d.id??d.spellId;
  if(returned!==undefined&&Number(returned)!==id)throw Error('Spell ID mismatch');
  const candidates=[d.icon,d.iconUrl,d.icon?.url,d.media?.icon,d.media?.iconUrl];
  const icon=candidates.find(v=>typeof v==='string'&&/^https:\/\/foreverdb\.net\/icons\/\d+\.webp$/.test(v))??null;
  await rpc('everpath_stage_spell',{p_id:id,p_payload:result,p_build:typeof result.build==='string'?result.build:null,p_icon:icon});
  results.push({id,status:'fetched',icon,keys:Object.keys(d)});
 }catch(e){results.push({id,status:'error',error:String(e.message).replace(/https?:\/\/[^ ]+/g,'[url]').slice(0,200)});break;}
 await new Promise(r=>setTimeout(r,3000));
}
console.log(JSON.stringify({requested:queue.length,results},null,2));
if(results.some(r=>r.status==='error'))process.exitCode=1;
