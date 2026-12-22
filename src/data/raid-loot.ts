import hyjal from './raid-loot/hyjal-summit.json' with {type:'json'};
/** `id` is null while the item has no page in the archive. `rare`: the one item per boss that drops far less often than the rest. */
export type RaidLoot={id:number|null;name:string;slot:string;itemLevel:string;boss:string;rare:boolean};
/** Drops reported per boss; slot and item level come from our own item archive. */
export const raidLoot:Record<string,RaidLoot[]>={'hyjal-summit':(hyjal as {boss:string;items:(string|number|null)[][]}[]).flatMap(b=>b.items.map(([id,name,slot,level],i)=>({id:id as number|null,name:String(name),slot:String(slot),itemLevel:level===null?'':String(level),boss:b.boss,rare:i===0})))};
