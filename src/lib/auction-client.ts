export async function auctionApi<T>(body:object,signal?:AbortSignal):Promise<T>{
 const r=await fetch('/__everpath/ah-explorer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});
 const result=await r.json();if(!r.ok)throw Error(result.error||'Auction lookup unavailable');return result as T;
}
export const auctionMoney=(amount:number|null|undefined)=>{if(amount==null||!Number.isFinite(amount))return 'Unavailable';const n=Math.max(0,Math.round(amount));return `${Math.floor(n/10000)}g ${Math.floor(n%10000/100)}s ${n%100}c`};
