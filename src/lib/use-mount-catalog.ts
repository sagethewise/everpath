import {useState} from 'react';
import {mountData,type ForeverMount} from '../data/mounts-imported';
let current:ForeverMount[]|null=null;
export function useMountCatalog(){
 const [mounts,setMounts]=useState(current??mountData.mounts),[loading,setLoading]=useState(false),[catalogMessage,setMessage]=useState('');
 async function refresh(){if(loading)return;setLoading(true);try{const response=await fetch('/__everpath/collection-catalog',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'mount'})});if(!response.ok)throw Error('Catalog unavailable');const result=await response.json() as {configured:boolean;entries:{id:number;name:string}[]};if(!result.configured){setMessage('Live catalog is not connected yet. Saved entries remain available.');return}const known=new Map(mountData.mounts.map(m=>[m.id,m]));current=result.entries.map(entry=>{const saved=known.get(entry.id);return saved?.name===entry.name?saved:{...entry,description:null,imageUrl:null,source:null,faction:null,requirements:null,mountItemId:null}});setMounts(current);setMessage('Latest Forever index loaded this session.')}catch{setMessage('Catalog refresh unavailable. Your saved catalog and collection are still available.')}finally{setLoading(false)}}
 const discovered=mountData.coverage?.discovered??mounts.length;
 return {mounts,loading,refresh,catalogMessage,missing:current?0:Math.max(0,discovered-mounts.length)};
}
