export function linearQuestChain<T extends {fromId:number;toId:number;relation:string}>(edges:T[],rootId:number,direction:'previous'|'next'):T[]|null;
