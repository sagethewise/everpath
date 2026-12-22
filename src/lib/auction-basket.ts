import {goTo} from './route';
export type BasketItem={itemId:number;name:string;quantity:number};
export const BASKET_KEY='everpath:auction-basket:v1';
export function validateBasket(value:unknown):BasketItem[]{
 if(!Array.isArray(value)||value.length>60)return [];
 const ids=new Set<number>();
 return value.filter((v):v is BasketItem=>{if(!v||!Number.isSafeInteger(v.itemId)||v.itemId<1||ids.has(v.itemId)||!Number.isSafeInteger(v.quantity)||v.quantity<1||v.quantity>100000||typeof v.name!=='string'||!v.name||v.name.length>180)return false;ids.add(v.itemId);return true});
}
export const basketFingerprint=(items:BasketItem[])=>items.map(i=>`${i.itemId}:${i.quantity}`).sort().join(',');

export function openAuctionBasket(items:BasketItem[]){
 const valid=validateBasket(items);if(valid.length!==items.length||!valid.length)throw Error('The material list is incomplete or exceeds 60 items.');
 sessionStorage.setItem('everpath:auction-basket-request:v1',JSON.stringify(valid));
 goTo('/auction?view=basket&load=request');
}
