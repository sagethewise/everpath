import herbs from '../data/gathering-reference.json';
import mining from '../data/gathering-mining-reference.json';
import skins from '../data/gathering-skinning-reference.json';
import fish from '../data/gathering-fishing-reference.json';
type Row={name:string;skill?:number|null;source?:string;materials?:{id:number}[];loot?:{id:number}[];levels?:number[];notes?:string;item?:{id:number}};
type Zone={name:string;nodes?:Row[];beasts?:Row[];pools?:Row[];loot?:{id:number}[];minSkill?:number;source?:string};
export type MaterialLead={zone:string;name:string;skill:number|null;profession:string;source:string;levels?:number[];note?:string};
export function materialLeads(id:number):MaterialLead[]{
 const out:MaterialLead[]=[];
 for(const [profession,raw] of [['herbalism',herbs],['mining',mining]] as const){const data=raw.data as {nodes:Row[];zones:Zone[]};for(const n of data.nodes.filter(n=>n.item?.id===id))for(const z of data.zones)for(const row of z.nodes??[])if(row.name===n.name){const source=row.source||n.source;if(source)out.push({zone:z.name,name:n.name,skill:n.skill??null,profession,source,note:row.notes})}}
 for(const z of skins.data.zones as Zone[])for(const b of z.beasts??[])if(b.materials?.some(m=>m.id===id)&&b.source)out.push({zone:z.name,name:b.name,skill:b.skill??null,profession:'skinning',source:b.source,levels:b.levels,note:b.notes});
 for(const z of fish.data.zones as Zone[])if(z.loot?.some(m=>m.id===id)&&z.source)out.push({zone:z.name,name:'Fishing',skill:z.minSkill??null,profession:'fishing',source:z.source});
 return out.sort((a,b)=>Number(!a.levels)-Number(!b.levels)||(a.skill??999)-(b.skill??999)||a.zone.localeCompare(b.zone));
}
