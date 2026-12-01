import type {ReactNode} from 'react';
import type {ItemRef,Cost} from '../data/atlas-details';
export function Copper({value}:{value:number|null|undefined}){return <>{value==null?'Price not reported':`${Math.floor(value/10000)}g ${Math.floor(value%10000/100)}s ${Number((value%100).toFixed(2))}c`}</>}
export function ItemList({items,renderName}:{items:ItemRef[];renderName?:(item:ItemRef)=>ReactNode}){return <ul className="ep-detail-list">{items.map((i,index)=><li key={`${i.id}:${i.name}:${index}`}><span>{renderName?renderName(i):i.name||`Item #${i.id}`}</span>{i.quantity!==null&&<small>× {i.quantity}</small>}</li>)}</ul>}
export function CostList({costs}:{costs:Cost[]}){return <>{costs.map((c,index)=><small key={index}>{c.amount} {c.name||(c.itemId?`Item #${c.itemId}`:`Currency #${c.currencyId}`)}</small>)}</>}
export function LookupState({loading,error,retry}:{loading:boolean;error:string;retry:()=>void}){return <>{loading&&<p role="status">Loading source details…</p>}{error&&<div className="ep-detail-error" role="status"><p>{error}</p><button onClick={retry}>Retry details</button></div>}</>}
