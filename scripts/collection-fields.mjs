/** Only explicit Forever fields are acquisition facts; IDs and names must both agree. */
const text=v=>typeof v==='string'?v.trim().slice(0,800):null;
const named=v=>text(v?.name)||text(v?.type)||text(v);
const id=v=>Number.isSafeInteger(v)&&v>0?v:null;
const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
export function collectionFields(entry,detail){
 if(!detail||detail.id!==entry.id||typeof detail.name!=='string'||detail.name.trim().toLowerCase()!==entry.name.trim().toLowerCase())return null;
 const source=named(detail.source)||text(detail.source_description);
 const req=detail.requirements;
 const requirements=text(req)||[named(req?.riding),named(req?.skill),number(req?.level)!==null?`Level ${req.level}`:null].filter(Boolean).join(' · ')||null;
 return {source,sourceType:text(detail.source?.type),sourceDescription:text(detail.source?.description)||text(detail.source_description),zone:named(detail.zone)||named(detail.location?.zone)||named(detail.location),description:text(detail.description),faction:named(detail.faction),requirements,itemId:id(detail.item?.id)||id(detail.item_id)||id(detail.teaching_item?.id),requiredLevel:number(detail.required_level??detail.requiredLevel??req?.level)};
}
