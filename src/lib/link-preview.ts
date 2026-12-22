export type PreviewKind='items'|'quests'|'spells';
export type ItemFactsData={icon?:string;quality?:string;slot?:string;type?:string;itemLevel?:number;requiredLevel?:number;binding?:string;unique?:boolean;damage?:{min:number;max:number};speed?:number;armor?:number;stats?:{name:string;value:number}[];effects?:{trigger?:string;text:string}[];classes?:string[];skill?:{profession:string;rank?:number};faction?:{name:string;standing?:string};sellPrice?:number;unconfirmed?:boolean};
export type LinkPreviewData=ItemFactsData&{name:string;
 level?:number;side?:string;zone?:string;start?:{name?:string;zone?:string};objectives?:{name:string;count?:number}[];rewards?:string[];
 rank?:string;school?:string;castTimeMs?:number;cooldownMs?:number;range?:number;cost?:string;description?:string};
/** The record a link opens, or null for every other link. */
export function previewTarget(href:string,origin:string):{kind:PreviewKind;id:number;key:string}|null{
 let url:URL;try{url=new URL(href,origin)}catch{return null}
 const m=url.origin===origin?/^\/(items|quests|spells)\/([1-9]\d{0,8})$/.exec(url.pathname):null;
 return m?{kind:m[1] as PreviewKind,id:Number(m[2]),key:m[1]+'/'+m[2]}:null;
}
/** A card with only the name repeats the link, so it is not shown. */
export function hasFacts(v:LinkPreviewData){return Object.keys(v).some(k=>!['name','icon','unconfirmed'].includes(k))}
type Box={left:number;top:number;right:number;bottom:number};
/** Below the link when it fits, otherwise above; never outside the window. */
export function placeCard(link:Box,card:{width:number;height:number},view:{width:number;height:number},gap=8){
 const below=link.bottom+gap,above=link.top-gap-card.height,fits=below+card.height<=view.height-gap;
 const top=fits||above<gap?below:above;
 return {left:Math.max(gap,Math.min(link.left,view.width-card.width-gap)),top:Math.max(gap,Math.min(top,view.height-card.height-gap))};
}
const saved=new Map<string,Promise<LinkPreviewData|null>>();
/** One request per record and visit. A failed request may be tried again on the next hover. */
export function loadPreview(key:string,read:typeof fetch=fetch):Promise<LinkPreviewData|null>{
 const known=saved.get(key);if(known)return known;
 const run=read('/previews/'+key).then(async r=>{if(r.status===404)return null;if(!r.ok)throw Error('Preview unavailable');const v=await r.json() as LinkPreviewData|null;return v&&typeof v.name==='string'&&hasFacts(v)?v:null});
 if(saved.size>=300)saved.delete(saved.keys().next().value!);
 saved.set(key,run);run.catch(()=>saved.delete(key));
 return run;
}
