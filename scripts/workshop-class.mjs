import {foreverFetch} from './forever-budget.mjs';
/** One fixed class request; never return credentials or arbitrary upstream URLs. */
export function createWorkshopClassService({env=process.env,fetchImpl=foreverFetch}={}){
 return async ({className})=>{
  if(className!=='druid')throw Error('Invalid workshop class');
  if(!env.FOREVERDB_API_KEY)throw Error('FOREVERDB_API_KEY is missing');
  const res=await fetchImpl('https://api.foreverdb.net/api/v1/classes/druid',{headers:{'X-API-Key':env.FOREVERDB_API_KEY,Accept:'application/json','User-Agent':'Everpath/2.12 (+https://everpath.zindangunlukleri.com)'},signal:AbortSignal.timeout(15000),redirect:'error'});
  if(!res.ok)throw Error('ForeverDB HTTP '+res.status);
  const raw=await res.json();
  if(env.FOREVERDB_DEVELOPER_ID&&raw.meta?.client&&raw.meta.client!==env.FOREVERDB_DEVELOPER_ID)throw Error('Source identity mismatch');
  if(!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data))throw Error('Invalid source response');
  // Preserve only public game fields, including nested rank and talent tree records.
  const fields=new Set(['id','spellId','spellID','rankSpellId','rankSpellIds','name','class','className','classId','abilities','spells','talents','trees','talentTrees','tree','spec','specialization','ranks','rank','maxRank','level','requiredLevel','learnedLevel','tier','column','description','tooltip','icon','iconUrl','school','castTime','range','cooldown','cost','costs','baseCost','passive','isPassive','prerequisite','prerequisites','prerequisiteRank','prerequisiteName','requiredRank','requiredTalent','newInForever','changedFromClassic','liveClient','dataFromBuild','sources','key','licence','license','label','url','before','after','field','value','type','status','changes','source','learnedFrom']);
  function clean(v,depth=0){if(depth>12)return null;if(typeof v==='string')return v.slice(0,12000);if(typeof v==='boolean'||typeof v==='number'||v===null)return v;if(Array.isArray(v))return v.slice(0,2000).map(x=>clean(x,depth+1));if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).filter(([k])=>fields.has(k)).map(([k,x])=>[k,clean(x,depth+1)]));return null}
  const data=clean(raw.data);
  if(!Object.keys(data).length)throw Error('Invalid class response schema');
  return {data,build:typeof raw.meta?.build==='string'?raw.meta.build:null,attribution:'Data from ForeverDB.net',attributionUrl:'https://foreverdb.net'};
 };
}
