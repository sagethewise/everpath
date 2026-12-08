import type {TransportService,TransportStop}from'../data/world-data-types';
type Filter={kind?:string;side?:string;origin?:string;destination?:string};
export type Departure={id:string;serviceId:string;kind:TransportService['kind'];side:string;from:TransportStop;next:TransportStop;continuations:TransportStop[];sequence:TransportStop[];boarding:{landmark:string;evidence:string};vehicleName:string|null;cyclic:boolean};
export function transportOrigins(services:TransportService[],filter?:Filter):TransportStop[];
export function transportDepartures(services:TransportService[],filter?:Filter):Departure[];
