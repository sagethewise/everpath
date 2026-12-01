import snapshot from './blizzard-mounts.json';
export type ForeverMount={id:number;name:string;description:string|null;imageUrl:string|null;source:string|null;faction:string|null;requirements:string|null;mountItemId:number|null};
export type ForeverMountSnapshot={schemaVersion:number;status:string;namespace:string;importedAt:string|null;limited:boolean;mounts:ForeverMount[];errors:{id?:number;message:string}[];coverage?:{discovered:number;processed:number;withImages:number}};
export const mountData=snapshot as ForeverMountSnapshot;
