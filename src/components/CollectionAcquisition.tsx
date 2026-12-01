import {useEffect,useState} from 'react';
import {collectionReference,type CollectionEntity,type CollectionKind,type CollectionReference,type SourceContact} from '../lib/collection-reference';
import './collection-acquisition.css';
type Purchase=SourceContact&{stack:number|null;pricePerItemCopper:number|null;limited:boolean;costs:{name:string|null;quantity:number|null}[];sourceLabel:string};
type Lead={id:number;name:string;method:string;type:string;zone:string|null;seenInForever:boolean|null;sourceLabel:string;sourceUrl:string};
type Item={id:number;name:string;requiredLevel:number|null;binding:string|null;sourceUrl:string;sources:Purchase[];leads?:Lead[]};
type Result={id:number;kind:CollectionKind;name:string;namespace:string;configured:boolean;fields:{source:string|null;sourceType:string|null;sourceDescription:string|null;zone:string|null;requirements:string|null;requiredLevel:number|null}|null;blizzardError:string|null;itemId:number|null;itemLinkEvidence:string|null;reference:CollectionReference|null;item:Item|null;lookupError:string|null;partial:boolean;candidates:{id:number;name:string}[]};
const money=(v:number)=>{const g=Math.floor(v/10000),s=Math.floor(v%10000/100),c=v%100;return [g?`${g}g`:'',s?`${s}s`:'',c?`${c}c`:''].filter(Boolean).join(' ')||'0c'};
const label=(e:string)=>e==='classic-reference'?'Classic reference · availability in Forever unconfirmed':e==='community-reference'?'Community reference · confirm in game':'Published reference · not a live API check';
const atlas=(contact:SourceContact)=>`#/atlas?mode=${contact.type==='boss'?'instances':'npcs'}&zone=${encodeURIComponent(contact.zone)}&q=${encodeURIComponent(contact.type==='boss'?contact.zone:contact.name)}`;
export function CollectionAcquisition({kind,entity}:{kind:CollectionKind;entity:CollectionEntity}){
 const saved=collectionReference(kind,entity),[check,setCheck]=useState(false),[candidate,setCandidate]=useState<number|null>(null),[attempt,setAttempt]=useState(0);
 const key=`${kind}:${entity.id}:${check}:${candidate}:${attempt}`;
 const [state,setState]=useState<{key:string;data:Result|null;loading:boolean;error:string}>({key:'',data:null,loading:false,error:''});
 useEffect(()=>{const controller=new AbortController();setState({key,data:null,loading:true,error:''});
  void fetch('/__everpath/collection-source',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,id:entity.id,checkItem:check,candidateItemId:candidate}),signal:controller.signal}).then(async r=>{const data=await r.json();if(!r.ok||data.id!==entity.id||data.kind!==kind||data.name!==entity.name)throw Error('Source lookup unavailable');return data as Result}).then(data=>{if(!controller.signal.aborted)setState({key,data,loading:false,error:''})}).catch(()=>{if(!controller.signal.aborted)setState({key,data:null,loading:false,error:'Live details could not be loaded. Saved references remain available.'})});
  return()=>controller.abort();
 },[kind,entity.id,key,check,candidate]);
 const data=state.key===key?state.data:null,loading=state.key!==key||state.loading,reference=data?.reference??saved;
 const item=data?.item,fields=data?.fields;
 const method=fields?.source||reference?.method||entity.source;
 const level=item?.requiredLevel??fields?.requiredLevel??reference?.requiredLevel;
 const binding=item?.binding??reference?.binding;
 const requirements=fields?.requirements||entity.requirements;
 const contacts=reference?.contacts??[];
 const purchases=item?.sources??[],leads=item?.leads??[];
 const remaining=contacts.filter(c=>!purchases.some(p=>(p.vendorId&&p.vendorId===(c.id??c.vendorId))||(p.name===c.name&&p.zone===c.zone)));
 return <section className="ep-collection-source" aria-label="How to obtain"><h3>How to obtain</h3>
  <p className="ep-source-method"><strong>{purchases.length?'Vendor':leads[0]?.method||method||'Source not documented yet'}</strong>{(fields?.zone||entity.zone)&&<span> · {fields?.zone||entity.zone}</span>}</p>
  {(level!=null||binding)&&<p className="ep-source-requirements">{level!=null?`Requires level ${level}`:''}{level!=null&&binding?' · ':''}{binding}</p>}
  {requirements&&requirements!==`Level ${level}`&&<p>{requirements}</p>}
  {fields?.sourceDescription&&<p>{fields.sourceDescription}</p>}
  {item&&<p className="ep-source-item">Source item: <a href={item.sourceUrl} target="_blank" rel="noreferrer">{item.name} ↗</a>{data?.itemLinkEvidence==='user-selected-item'&&<small>Selected search result. Its relationship to this {kind} has not been verified.</small>}</p>}
  {purchases.map(p=><div className="ep-source-contact" key={p.vendorId??`${p.name}:${p.zone}`}><div><strong>{p.name}</strong><span>{p.zone||'Zone not reported'}</span><small>{p.seenInForever===true?'Reported in Forever':p.seenInForever===false?'Not yet observed in Forever':'Inventory matched · Forever observation unknown'}</small></div><div>{p.priceCopper!=null?<strong>{money(p.priceCopper)}{p.stack&&p.stack>1?` / ${p.stack}`:''}</strong>:<span>Price not reported</span>}{p.pricePerItemCopper!=null&&p.stack&&p.stack>1?<small>{money(p.pricePerItemCopper)} each</small>:null}{p.costs?.map((c,i)=><small key={i}>{c.quantity??'?'} × {c.name||'Other currency'}</small>)}{p.limited&&<small>Limited stock</small>}{p.zone&&<a href={atlas(p)}>Find NPC in Atlas →</a>}</div></div>)}
  {leads.map((lead,i)=><div className="ep-source-contact" key={`${lead.type}:${lead.id}:${i}`}><div><strong>{lead.method}: {lead.name}</strong><span>{lead.zone}</span><small>{lead.seenInForever===true?'Reported in Forever':lead.sourceLabel}</small></div><a href={lead.type==='quest'?`#/atlas?mode=quests&zone=${encodeURIComponent(lead.zone||'Teldrassil')}&id=quest-id:${lead.id}`:lead.sourceUrl} target={lead.type==='quest'?undefined:'_blank'} rel="noreferrer">{lead.type==='quest'?'Open quest →':'View source ↗'}</a></div>)}
  {remaining.map((contact,i)=><div className="ep-source-contact" key={`${contact.name}:${contact.zone}:${i}`}><div><strong>{contact.name}</strong><span>{contact.zone}</span><small>{label(reference?.evidence||'')}</small></div><div>{contact.priceCopper!=null&&<strong>{money(contact.priceCopper)} <small>saved price</small></strong>}<a href={atlas(contact)}>{contact.type==='boss'?'Find instance in Atlas →':'Find NPC in Atlas →'}</a></div></div>)}
  {!contacts.length&&!purchases.length&&!leads.length&&<p className="subtle">{reference?.questId?'The published guide links a class quest. Open it for reported prerequisites, starter and turn-in contacts.':reference?.itemId?'A teaching item is linked below. Check its current sources for vendors, drops or quest rewards.':'Check the available item records for an acquisition lead.'}</p>}
  {reference&&<a className="ep-source-credit" href={reference.sourceUrl} target="_blank" rel="noreferrer">{reference.sourceUrl.includes('foreverdb.net')?'Reference: ForeverDB.net':'Reference: foreverbase.org'} ↗</a>}
  {(item||Boolean(data?.candidates.length))&&!reference?.sourceUrl.includes('foreverdb.net')&&<a className="ep-source-credit" href="https://foreverdb.net" target="_blank" rel="noreferrer">Data: ForeverDB.net ↗</a>}
  {reference?.questId&&<p><a href={`#/atlas?mode=quests&zone=Teldrassil&id=quest-id:${reference.questId}`}>Open related quest in Living Atlas →</a></p>}
  {(!reference?.questId||reference.itemId)&&<div className="ep-source-check"><button type="button" className="btn btn-outline" disabled={loading} onClick={()=>{setCheck(true);setAttempt(a=>a+1)}}>{loading?'Checking source…':check?'Check again':reference?.itemId?'Check current item sources':'Find source items'}</button><small>Looks up this {kind} only. Results are cached.</small></div>}
  {data?.candidates.length? <div className="ep-source-candidates"><p>Possible source items — select one to inspect. A name match alone does not confirm that it teaches this {kind}.</p>{data.candidates.map(c=><button type="button" key={c.id} disabled={loading} onClick={()=>{setCandidate(c.id);setAttempt(a=>a+1)}}>{c.name} <small>#{c.id}</small></button>)}</div>:check&&data&&!data.item&&!data.lookupError?<p role="status">No matching source items were returned. This does not mean the {kind} is unobtainable.</p>:null}
  {(state.key===key&&state.error||data?.lookupError)&&<p className="subtle" role="status">{data?.lookupError||state.error}</p>}
  {data?.partial&&<p className="subtle">Some source records could not be checked. The list may be incomplete.</p>}
  <details className="ep-source-coverage"><summary>Source & coverage</summary><p>Collection identity: Blizzard Forever. {data?.configured?`Latest detail checked in ${data.namespace}.`:'Saved catalog; live Blizzard details are not connected.'} {data?.blizzardError}</p>{data?.itemLinkEvidence==='reference'&&<p>The teaching-item link comes from a published reference. It is separate from native API verification.</p>}<p>Exact item IDs are required for vendor inventory matches. Missing prices, locations and coordinates are left unknown. Classic references do not confirm current Forever availability.</p><a href="https://foreverdb.net" target="_blank" rel="noreferrer">Item and vendor data: ForeverDB.net ↗</a></details>
 </section>;
}
