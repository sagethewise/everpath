export function petLocation<T extends {petId:number;petName:string}>(pet:{id:number;name:string},references:T[]):T|null;
