export type ItemRef={id:number|null;name:string;quantity:number|null;source?:string};
export type QuestContact={id:number|null;type:string;name:string;zone:string;mapId:number|null;coordinates:{x:number;y:number}|null;instance:string;source:string;seenInForever:boolean|null};
export type QuestLink={id:number;name:string;relation:string;source:string};
export type QuestChain={previous:QuestLink[];next:QuestLink[];questLine:{name:string;part:number|null;of:number|null}|null};
export type QuestDetail={id:number;name:string;zone:string;level:number|null;requiredLevel:number|null;side:string;source:string;knownInForever:boolean|null;starts:QuestContact[];ends:QuestContact[];chain:QuestChain;sourceUrl:string};
export type SkillRange={min:number|null;max:number|null;zones:string[];notes:string};
export type LevelRange={min:number|null;max:number|null};
export type GatheringInfo={type:string;skillScope?:'zone'|'resource';levels?:LevelRange|null;creatureId?:number|null;products?:ItemRef[]};
export type GatheringZone={name:string;minSkill:number|null;maxSkill?:number|null;noEscapeSkill?:number|null;observedSpots?:number|null;levels?:LevelRange|null;loot?:ItemRef[];pools?:{name:string;products:ItemRef[]}[];source:string};
export type ProfessionRank={name:string;minSkill:number|null;skillCap:number|null;requiredLevel:number|null;costCopper:number|null};
export type Cost={name:string;amount:number;itemId:number|null;currencyId:number|null};
export type VendorItem={id:number|null;name:string;priceCopper:number|null;unitPriceCopper:number|null;stack:number|null;limited:boolean|null;stock:number|null;costs:Cost[];seenInForever:boolean|null;source:string};
export type VendorInventory={hasInventory:boolean;title:string;items:VendorItem[];inventoryCount:number;offset:number;nextOffset:number|null;partial:boolean;reputationFaction:{id:number|null;name:string}|null;source:string;sourceUrl:string};
export type TrainerPage={profession:string;ranks:ProfessionRank[];recipes:{id:number;name:string;skill:number|null;costCopper:number|null;source:string;seenInForever:boolean}[];offset:number;scanned:number;total:number|null;nextOffset:number|null;partial:boolean;sourceUrl:string};
export type ChangePage={supported:boolean;changes:{name:string;summary:string;field:string;before:string;after:string;verified:boolean|null;source:string;date:string}[];checkedCount:number;total:number|null;partial:boolean;sourceUrl:string};
export type FavorGuideData={currency:string;crates:{id:number|null;name:string;requiredLevel:number|null;favor:number|null;bundles:ItemRef[];source:string}[];vendors:{contact:QuestContact|null;items:{id:number|null;name:string;favor:number|null;reputation:string;costs:Cost[]}[]}[];note:string;supported:boolean;sourceUrl:string};

export type ItemDetailsData={id:number;name:string;requiredLevel:number|null;itemLevel:number|null;binding:string;sellPriceCopper:number|null;description:string;stats:{name:string;value:number}[];disenchant:ItemRef[];disenchantSource:string;source:string;sourceUrl:string};
