export const WORLD_CROPS={Azeroth:{x:0,y:0,width:100,height:100},Kalimdor:{x:5,y:0,width:40,height:80},'Eastern Kingdoms':{x:62,y:0,width:36,height:84}};
export function worldPinPosition(pin,scope){const c=WORLD_CROPS[scope]??WORLD_CROPS.Azeroth;return {x:100*(pin.x-c.x)/c.width,y:100*(pin.y-c.y)/c.height}}
