// One-time initialization of the approved quest archive sync, using existing server credentials.
const branch=process.env.VERCEL_GIT_COMMIT_REF;
if(process.env.VERCEL_ENV!=='preview'||branch!=='feature/dungeon-journal'){console.log('Quest sync bootstrap skipped outside its preview branch');process.exit(0)}
const base='https://sabqnocmojsvqchufplj.supabase.co',key=process.env.SUPABASE_SECRET_KEY,provider=process.env.FOREVERDB_API_KEY;
if(!key||!provider||(process.env.NEXT_PUBLIC_SUPABASE_URL??process.env.SUPABASE_URL??'').replace(/\/$/,'')!==base){console.error('Quest sync bootstrap: required server configuration unavailable');process.exit(1)}
const headers={apikey:key,'Content-Type':'application/json'};if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
try{
 const response=await fetch(base+'/rest/v1/rpc/everpath_quest_job_enable',{method:'POST',headers,body:JSON.stringify({p_key:provider}),redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!response.ok){console.error('Quest sync bootstrap HTTP '+response.status);process.exit(1)}
 const enabled=await response.json();console.log(enabled===true?'Quest sync initialized in encrypted Supabase Vault':'Quest sync already initialized; no credential changed');
}catch{console.error('Quest sync bootstrap failed without logging credentials');process.exit(1)}
