/** Everpath Blizzard server-only data source adapter. No client-side imports. */
const sources = Object.freeze({
  foreverStatic:{env:'BLIZZARD_NAMESPACE',fallback:'static-forever-eu',prefix:'static-forever-'},
  foreverDynamic:{env:'BLIZZARD_DYNAMIC_NAMESPACE',fallback:'dynamic-forever-eu',prefix:'dynamic-forever-'},
  classicStatic:{env:'BLIZZARD_CLASSIC_STATIC_NAMESPACE',fallback:'static-classic1x-eu',prefix:'static-classic1x-'},
  classicDynamic:{env:'BLIZZARD_CLASSIC_DYNAMIC_NAMESPACE',fallback:'dynamic-classic1x-eu',prefix:'dynamic-classic1x-'}
});
export function sourceConfig(env=process.env){
  const region=(env.BLIZZARD_REGION||'eu').toLowerCase();
  if(!['eu','us','kr','tw'].includes(region))throw Error('Invalid Blizzard region');
  const namespaces={};
  for(const [name,definition] of Object.entries(sources)){
    const value=env[definition.env]||definition.fallback;
    if(!value.startsWith(definition.prefix)||!value.endsWith(`-${region}`))throw Error(`Invalid ${definition.env} namespace for ${region}`);
    namespaces[name]=value;
  }
  return {region,locale:env.BLIZZARD_LOCALE||'en_GB',namespaces};
}
export function dataUrl(config,source,resource){
  if(!(source in sources))throw Error('Unknown data source');
  if(!/^\/(?:item\/[1-9]\d*|media\/item\/[1-9]\d*|playable-class\/index|playable-race\/index|ruleset\/index)$/.test(resource))throw Error('Resource not allowlisted');
  if(resource==='ruleset/index' || resource==='/ruleset/index'){
    if(!source.endsWith('Dynamic'))throw Error('Ruleset requires dynamic namespace');
  } else if(source.endsWith('Dynamic'))throw Error('Item/class queries require static namespace');
  const url=new URL(`https://${config.region}.api.blizzard.com/data/wow${resource}`);
  url.searchParams.set('namespace',config.namespaces[source]);url.searchParams.set('locale',config.locale);
  return url.toString();
}
export async function accessToken(env=process.env,fetcher=fetch){
  const id=env.BLIZZARD_CLIENT_ID||env.BNET_CLIENT_ID,secret=env.BLIZZARD_CLIENT_SECRET||env.BNET_CLIENT_SECRET;
  if(!id||!secret)throw Error('Missing Blizzard OAuth credentials');
  const response=await fetcher('https://oauth.battle.net/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(`${id}:${secret}`).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=client_credentials',signal:AbortSignal.timeout(12000),redirect:'error'});
  if(!response.ok)throw Error(`OAuth HTTP ${response.status}`);
  const json=await response.json();if(typeof json.access_token!=='string')throw Error('OAuth response missing token');return json.access_token;
}
export async function query({config,source,resource,token,fetcher=fetch}){
  const url=dataUrl(config,source,resource);
  const response=await fetcher(url,{headers:{Authorization:`Bearer ${token}`,Accept:'application/json'},signal:AbortSignal.timeout(12000),redirect:'error'});
  if(!response.ok)return {ok:false,status:response.status};
  const raw=await response.text();if(raw.length>250000)return {ok:false,status:response.status,reason:'response_too_large'};
  let data;try{data=JSON.parse(raw)}catch{return {ok:false,status:response.status,reason:'invalid_json'}}
  return {ok:true,status:response.status,data};
}
export function itemSummary(data){
  if(!data || typeof data!=='object')return null;
  return {id:Number.isInteger(data.id)?data.id:null,name:typeof data.name==='string'?data.name:null,level:Number.isInteger(data.level)?data.level:null,quality:typeof data.quality?.type==='string'?data.quality.type:null};
}
export function compareItems(forever,classic){
  if(!forever?.id||!classic?.id||forever.id!==classic.id)return {match:'unmatched'};
  const changed=[];
  for(const field of ['name','level','quality'])if(forever[field]!==null&&classic[field]!==null&&forever[field]!==classic[field])changed.push(field);
  return {match:'shared_item_id',changedFields:changed,comparisonIsNotProofOfForeverChange:true};
}
export function provenance(source){return {source,gameVersion:source.startsWith('classic')?'Classic Era reference':'Forever',verifiedInForever:source.startsWith('forever')?null:false};}
