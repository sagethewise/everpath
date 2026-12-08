/** Import only licensed client transport directions and flight identities; never game artwork. */
import fs from 'node:fs';import path from 'node:path';import {execFileSync}from'node:child_process';import {fileURLToPath}from'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export function importOpenMapTransport(sourceRoot){
 const license=fs.readFileSync(path.join(sourceRoot,'LICENSE'),'utf8');if(!license.startsWith('MIT License')||!license.includes('code, data tables and tools'))throw Error('Review upstream data-table license before importing');
 const file='OpenMap/Data/Forever/Places.lua',raw=fs.readFileSync(path.join(sourceRoot,file),'utf8');
 const source={name:'OpenMap client data tables',url:'https://github.com/openmap-world/openmap',commit:execFileSync('git',['-C',sourceRoot,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),file,build:/build ([\d.]+)/.exec(raw)?.[1]??null,license:'MIT',licenseText:license,checkedAt:'2026-12-08'};
 const H=(id,name,zone)=>({id,name,zone});
 const definitions=[
 ["Booty Bay - Ratchet",'ratchet-booty-bay','both',[H('ratchet','Ratchet','The Barrens'),H('booty-bay','Booty Bay','Stranglethorn Vale')]],
 ["Grom'gol - Orgrimmar",'gromgol-orgrimmar','horde',[H('gromgol','Grom’gol Base Camp','Stranglethorn Vale'),H('orgrimmar','Orgrimmar','Orgrimmar')]],
 ['Menethil Ships','menethil-theramore','alliance',[H('menethil','Menethil Harbor','Wetlands'),H('theramore','Theramore Isle','Dustwallow Marsh')]],
 ["Rut'theran - Auberdine",'teldrassil-auberdine','alliance',[H('ruttheran','Rut’theran Village','Teldrassil'),H('auberdine','Auberdine','Darkshore')]],
 ['Orgrimmar Zepplins','gromgol-brill','horde',[H('gromgol','Grom’gol Base Camp','Stranglethorn Vale'),H('brill','Brill','Tirisfal Glades')]],
 ['Orgrimmar Zepplins','orgrimmar-brill','horde',[H('orgrimmar','Orgrimmar','Orgrimmar'),H('brill','Brill','Tirisfal Glades')]],
 ['Feathermoon - Feralas','feathermoon-ferry','alliance',[H('feathermoon','Feathermoon Stronghold','Feralas'),H('feralas-coast','Feralas coast','Feralas')]],
 ['Menethil - Southshore - Auberdine','menethil-southshore-auberdine','alliance',[H('menethil','Menethil Harbor','Wetlands'),H('southshore','Southshore','Hillsbrad Foothills'),H('auberdine','Auberdine','Darkshore')]],
 ['Steamwheedle Port - Powderfuse Port','tanaris-riverglades','both',[H('steamwheedle','Steamwheedle Port','Tanaris'),H('powderfuse','Powderfuse Port','Riverglades')]],
 ['Alterac Mountains - Zephras Isle','alterac-zephras','unknown',[H('dalaran','Dalaran airship dock','Alterac Mountains'),H('zephras','Valanaar Skydocks','Zephras Isle')]],
 ['Mulgore - Zephras Isle','thunder-bluff-zephras','horde',[H('mulgore','Skywatcher Plateau','Mulgore'),H('zephras','Valanaar Skydocks','Zephras Isle')]],
 ['Stormwind - Auberdine','auberdine-stormwind','alliance',[H('auberdine','Auberdine','Darkshore'),H('stormwind','Stormwind Harbor','Stormwind City')]],
 ];
 const lines=[...raw.split('transports = {')[1].split('sailings = {')[0].matchAll(/\{ "(boat|zeppelin|airship)", "([^"]+)", (\d+), ([-\d.]+), ([-\d.]+), (\d+), ([-\d.]+), ([-\d.]+) \}/g)].map(m=>({kind:m[1]==='boat'?'ship':m[1],label:m[2],fromWorld:{mapId:Number(m[3]),x:Number(m[4]),y:Number(m[5])},toWorld:{mapId:Number(m[6]),x:Number(m[7]),y:Number(m[8])}}));
 const services=definitions.map(([label,id,side,stops],index)=>{
  let rows=lines.filter(l=>l.label===label);if(label==='Orgrimmar Zepplins')rows=rows.filter(l=>index===4?l.fromWorld.mapId===0&&l.toWorld.mapId===0:l.fromWorld.mapId!==l.toWorld.mapId);
  const unique=[...new Map(rows.flatMap(r=>[r.fromWorld,r.toWorld]).map(p=>[`${p.mapId}:${p.x}:${p.y}`,p])).values()];
  // Point order is explicit from source rows: shuttle A→B/B→A; loop A→B/B→C/C→A.
  if(unique.length!==stops.length)throw Error(`Unexpected source stops for ${id}`);
  const anchors={
   'ratchet-booty-bay':[1,-1005.6,-3841.6],'gromgol-orgrimmar':[0,-12464,231.6],'menethil-theramore':[0,-3905.2,-585.8],'teldrassil-auberdine':[1,8532,1023.7],'gromgol-brill':[0,-12406.9,211.8],'orgrimmar-brill':[1,1318.1,-4658],'feathermoon-ferry':[1,-4197.3,3286.6],'menethil-southshore-auberdine':[0,-3709.5,-575.1],'tanaris-riverglades':[1,-6932.6,-4950.8],'alterac-zephras':[0,544.8,424.2],'thunder-bluff-zephras':[1,-802,366.5],'auberdine-stormwind':[1,6548.3,942.2]
  };
  const expected=anchors[id],first=unique[0];if(!expected||first.mapId!==expected[0]||first.x!==expected[1]||first.y!==expected[2])throw Error(`Review changed source point order / identity for ${id}`);
  const cyclic=id==='menethil-southshore-auberdine';
  const bindings=unique.map((p,i)=>({...stops[i],world:p}));
  const identity=p=>bindings.find(b=>b.world.mapId===p.mapId&&b.world.x===p.x&&b.world.y===p.y).id;
  return {id,kind:rows[0].kind,side,stops:bindings,legs:rows.map(r=>({from:identity(r.fromWorld),to:identity(r.toWorld)})),cyclic,availability:'client-reference',vehicleName:id==='menethil-theramore'?"Proudmore’s Treasure":id==='teldrassil-auberdine'?'Moonspray':id==='feathermoon-ferry'?'Feathermoon Ferry':null,boarding:{}};
 });
 for(const service of services){for(const stop of service.stops){let landmark='unconfirmed';if(stop.id==='menethil')landmark=service.id==='menethil-theramore'?'south-pier':'north-pier';if(stop.id==='auberdine')landmark=service.id==='teldrassil-auberdine'?'north-pier':service.id==='auberdine-stormwind'?'middle-pier':'south-pier';service.boarding[stop.id]={landmark,evidence:landmark==='unconfirmed'?'exact-pier-unconfirmed':'relative-client-dock-position'};}}
 // Tram endpoints retained from the existing ForeverDB reference; not invented from sea legs.
 services.push({id:'deeprun-tram',kind:'tram',side:'alliance',stops:[H('stormwind-tram','Stormwind · Dwarven District','Stormwind City'),H('ironforge-tram','Ironforge · Tinker Town','Ironforge')],legs:[{from:'stormwind-tram',to:'ironforge-tram'},{from:'ironforge-tram',to:'stormwind-tram'}],cyclic:false,availability:'client-reference',vehicleName:'Deeprun Tram',boarding:{},sourceUrl:'https://foreverdb.net/travel'});
 const flightFile='OpenMap/Data/Forever/FlightData.lua',flightFileText=fs.readFileSync(path.join(sourceRoot,flightFile),'utf8'),flightRaw=flightFileText.split('paths = {')[0];
 const flightIdentities=[...flightRaw.matchAll(/\[(\d+)\] = \{ "([^"]+)", (\d+), [-\d.]+, [-\d.]+, (\d+)(?:, "([^"]+)")? \}/g)].map(m=>({id:Number(m[1]),continent:Number(m[3]),hub:m[2].split(',')[0],label:m[2],side:Number(m[4])===1?'alliance':Number(m[4])===2?'horde':Number(m[4])===3?'both':'unknown',classRestriction:m[5]??null,zone:m[2].split(',').slice(1).join(',').trim(),scope:m[2].includes('Alterac Valley')?'battleground':'world'}));
 const identities=new Set(flightIdentities.map(n=>n.id));
 const flightPaths=[...flightFileText.split('paths = {')[1].matchAll(/^\s*\{ (\d+), (\d+), (\d+), (\d+), \{/gm)].map(m=>({from:Number(m[1]),to:Number(m[2]),baseCopper:Number(m[4]),sourceKind:'client-reference',build:/build ([\d.]+)/.exec(flightFileText)?.[1]??null}));
 if(!flightPaths.length||flightPaths.some(r=>!identities.has(r.from)||!identities.has(r.to)||r.from===r.to)||new Set(flightPaths.map(r=>`${r.from}>${r.to}`)).size!==flightPaths.length)throw Error('Review invalid or duplicate client flight endpoints');
 return {schemaVersion:2,source:{...source,flightFile,flightBuild:/build ([\d.]+)/.exec(flightFileText)?.[1]??null},flightPaths,policy:'Directed source legs only. No reverse sea leg inferred. Relative north/middle/south pier hints compare the source dock world-X (north) within Menethil/Auberdine only; these are not verified in-game pier numbers. No map-percent coordinates or schedules generated. Tram uses existing public client reference. Historical reference archive stays in transit-reference.json.',services,flightIdentities};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const arg=process.argv.find(v=>v.startsWith('--source='));if(!arg)throw Error('Use --source=/checkout/openmap');const data=importOpenMapTransport(arg.slice(9));fs.writeFileSync(path.join(root,'src/data/transport-departures.json'),JSON.stringify(data,null,2)+'\n');fs.mkdirSync(path.join(root,'docs/licenses'),{recursive:true});fs.copyFileSync(path.join(arg.slice(9),'LICENSE'),path.join(root,'docs/licenses/OpenMap.txt'));console.log(JSON.stringify({services:data.services.length,legs:data.services.reduce((n,s)=>n+s.legs.length,0),flightIdentities:data.flightIdentities.length,flightPaths:data.flightPaths.length}));
}
