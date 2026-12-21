const slugValid=v=>typeof v==='string'&&/^[a-z0-9-]{1,80}$/.test(v);
const id=v=>Number.isSafeInteger(v)&&v>0&&v<=999999999;
const text=v=>typeof v==='string'&&v.trim().length>0;
const validLink=v=>v&&id(v.id)&&text(v.relation)&&text(v.name);
export function parseInstanceAccess(r,slug){
 if(r?.source!=='supabase-archive'||r.slug!==slug||!Array.isArray(r.rows)||r.rows.length>100)throw Error('Invalid instance access archive');
 const keys=new Set();
 for(const a of r.rows){
  if(!a||!slugValid(a.key)||keys.has(a.key)||!['initial-entry','alternate-entrance','internal-progression','preparation','reward'].includes(a.scope)||!['required','not-announced','unverified','optional','related'].includes(a.requirement)||!['attunement','key','quest','class-quest','reputation'].includes(a.kind)||!['alliance','horde','both'].includes(a.faction)||!['published-guide','editorial-guide','classic-reference'].includes(a.evidence)||a.evidence==='classic-reference'&&a.requirement==='required'||!Array.isArray(a.classes)||a.classes.some(c=>!slugValid(c))||!Array.isArray(a.note)||a.note.length!==3||a.note.some(n=>!text(n))||!text(a.sourceRef)||!text(a.reviewedOn))throw Error('Invalid access row');
  if(a.quest!==null&&(!id(a.quest?.id)||!text(a.quest.name)||!['indexed','detailed'].includes(a.quest.status)||!Array.isArray(a.quest.chain?.previous)||!Array.isArray(a.quest.chain?.next)||[...a.quest.chain.previous,...a.quest.chain.next].some(l=>!validLink(l))))throw Error('Invalid quest anchor');
  if(a.item!==null&&(!/^[1-9]\d{0,8}$/.test(a.item?.id)||typeof a.item.id!=='string'||!text(a.item.name)))throw Error('Invalid item anchor');
  keys.add(a.key);
 }
 return r;
}
export function createInstanceAccessService({rpc}){
 return async({slug}={})=>{
  if(!slugValid(slug))throw Error('Invalid instance slug');
  return parseInstanceAccess(await rpc('everpath_instance_access',{p_slug:slug}),slug);
 };
}
