type ServerRecord={path:string;record:unknown};
let saved:ServerRecord|null|undefined;
function load():ServerRecord|null{
 if(saved!==undefined)return saved;
 try{saved=JSON.parse(document.getElementById('ep-record')?.textContent??'null') as ServerRecord|null}catch{saved=null}
 return saved;
}
/** Record that came with the page, so an item, quest or spell opened by its address needs no second request. */
export function serverRecord(path:string):unknown{const found=load();return found?.path===path?found.record:null}
