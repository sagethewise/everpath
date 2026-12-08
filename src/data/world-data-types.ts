export type ObservedPosition={zone:string;mapId:number;x:number;y:number;source?:string};
export type FlightNode={id:number;npcId:number|null;name:string;zone:string;coordinates:{x:number;y:number}|null;positions:ObservedPosition[];source:string};
export type FlightRoute={key:string;from:number;to:number;hops:number[];costs:Record<string,number>;seconds:Record<string,number>;frequentFlierRank:number;build:string};
export type TravelData={transportRoutes:TransportRoute[];portals:PortalDestination[];nodes:FlightNode[];routes:FlightRoute[];routeCount:number;path:{segments:FlightRoute[];hops:number[];totalCopper:number|null;minSeconds:number|null;maxSeconds:number|null}|null;teleports:{id:number;name:string;positions:ObservedPosition[];build:string}[];partial:boolean;unavailable:string[];sourceUrl:string};
export type HunterBeast={id:number;name:string;familyIds:number[];levels:number[];tamed:boolean;lore:{tameable?:Record<string,Record<string,number>>;diet?:Record<string,Record<string,number>>}|null;diet:Record<string,Record<string,number>>;abilities:number[];attackSpeeds:string[];positions:ObservedPosition[];build:string};
export type HunterPetData={beasts:HunterBeast[];training:{id:number;level:number|null;costs:Record<string,number>;families:Record<string,number>}[];sourceUrl:string};

export type TransportRoute={id:string;kind:'ship'|'zeppelin'|'airship'|'tram';side:'alliance'|'horde'|'both'|'unknown';stops:{name:string;zone:string}[];direction:'reported-stop-order';availability:'client-reference'|'legacy-unconfirmed';sourceUrl:string;source:string;checkedAt:string;fareCopper:number|null;seconds:number|null};
export type PortalDestination={id:number;name:string;destination:string;requiredLevel:number|null;build:string;originKind:'mage-created';sourceUrl:string};
