export type QuestChainStage={ids:number[];relations:string[];choice:boolean};
export function questChainStages(edges:{fromId:number;toId:number;relation:string}[],rootId:number,direction:'previous'|'next'):QuestChainStage[]|null;
