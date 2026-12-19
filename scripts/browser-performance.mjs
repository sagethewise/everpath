import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.EVERPATH_BROWSER_URL||'http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true});
const throttled=process.env.EVERPATH_LAB_THROTTLE==='1';
const cases=[
 {name:'home-alliance-mobile',width:375,height:812,faction:'alliance',route:''},
 {name:'home-horde-mobile',width:375,height:812,faction:'horde',route:''},
 {name:'home-alliance-desktop',width:1440,height:900,faction:'alliance',route:''},
 {name:'professions-mobile',width:375,height:812,faction:'alliance',route:'professions'},
 {name:'atlas-desktop',width:1440,height:900,faction:'alliance',route:'atlas'}
];
try{
 for(const scenario of cases){
  const context=await browser.newContext({viewport:{width:scenario.width,height:scenario.height}});
  try{
   // Local preview only: isolate third-party requests so lab results are reproducible.
   const origin=new URL(base).origin;
   await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   await context.addInitScript(({faction})=>{
    try{localStorage.setItem('everpath:faction',faction);localStorage.setItem('everpath:language','en')}catch{}
    const metrics={lcp:null,cls:0,events:[],longTasks:[],shifts:[],supported:PerformanceObserver.supportedEntryTypes};
    window.__everpathLab=metrics;
    let sessionStart=0,lastShift=0,sessionValue=0;
    const observe=(type,fn,options={})=>{if(metrics.supported.includes(type))new PerformanceObserver(list=>{for(const e of list.getEntries())fn(e)}).observe({type,buffered:true,...options})};
    observe('largest-contentful-paint',e=>metrics.lcp={ms:e.startTime,size:e.size,tag:e.element?.tagName??null,url:e.url||null});
    observe('layout-shift',e=>{if(e.hadRecentInput)return;metrics.shifts.push({ms:e.startTime,value:e.value,sources:(e.sources??[]).map(s=>({tag:s.node?.nodeName??null,id:s.node?.id??null,className:s.node?.getAttribute?.('class')??null,previous:{x:s.previousRect.x,y:s.previousRect.y,width:s.previousRect.width,height:s.previousRect.height},current:{x:s.currentRect.x,y:s.currentRect.y,width:s.currentRect.width,height:s.currentRect.height}}))});if(sessionValue&&e.startTime-lastShift<1000&&e.startTime-sessionStart<5000)sessionValue+=e.value;else{sessionStart=e.startTime;sessionValue=e.value}lastShift=e.startTime;metrics.cls=Math.max(metrics.cls,sessionValue)});
    observe('event',e=>{if(e.interactionId)metrics.events.push({id:e.interactionId,duration:e.duration,name:e.name})},{durationThreshold:16});
    observe('longtask',e=>metrics.longTasks.push(e.duration));
   },{faction:scenario.faction});
   const page=await context.newPage();
   if(throttled){const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});}
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+(scenario.route?'/#/'+scenario.route:''),{waitUntil:'domcontentloaded'});
   await page.locator('.ep-language-select').waitFor({state:'attached',timeout:throttled?60000:15000});
   await page.locator('main h1').waitFor({timeout:throttled?60000:15000});
   // Observe the final route and its image, not merely the static homepage or loading shell.
   if(scenario.route==='atlas'){await page.locator('.ep-atlas-app').waitFor({timeout:60000});await page.waitForFunction(()=>{const image=document.querySelector('.ep-world-art img');return image?.complete&&image.naturalWidth>0},null,{timeout:90000});}
   if(scenario.route==='professions')await page.locator('.page-body--wide .page-hero').waitFor({timeout:60000});
   if(throttled)await page.waitForLoadState('networkidle',{timeout:90000});
   await page.evaluate(()=>document.fonts.ready);
   await page.waitForTimeout(1500);
   const initial=await page.evaluate(()=>({lcp:window.__everpathLab.lcp,cls:window.__everpathLab.cls,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null,resources:performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin)).map(e=>({path:new URL(e.name).pathname,transfer:e.transferSize,encoded:e.encodedBodySize,initiator:e.initiatorType,startMs:e.startTime,durationMs:e.duration})),shifts:window.__everpathLab.shifts,supported:window.__everpathLab.supported}));
   // A real local user interaction, not a synthetic event dispatched from JS.
   const menu=page.locator('.menu-btn');
   if(await menu.isVisible()){await menu.click();await menu.click()}else{
    const language=page.locator('.ep-language-select');
    if(await language.isVisible()){await language.selectOption('tr');await language.selectOption('en')}
   }
   await page.waitForTimeout(300);
   const interaction=await page.evaluate(()=>({events:window.__everpathLab.events,longTasks:window.__everpathLab.longTasks}));
   const durations=new Map();for(const event of interaction.events)durations.set(event.id,Math.max(durations.get(event.id)??0,event.duration));
   const resourceBytes=initial.resources.reduce((sum,r)=>sum+r.transfer,0);
   const byPath=new Map();for(const resource of initial.resources){const group=byPath.get(resource.path)??[];group.push(resource);byPath.set(resource.path,group)}
   const repeatedTransfers=[...byPath.entries()].filter(([,group])=>group.filter(r=>r.transfer>0).length>1).map(([path,group])=>({path,requests:group,bytes:group.reduce((n,r)=>n+r.transfer,0)})).sort((a,b)=>b.bytes-a.bytes);
   console.log('Everpath lab: '+JSON.stringify({case:scenario.name,profile:throttled?'throttled-4x-cpu':'unthrottled',httpCacheDisabledByRouting:true,largestLayoutShifts:initial.shifts.sort((a,b)=>b.value-a.value).slice(0,5),repeatedTransfers,lcpMs:initial.lcp?.ms??null,lcpElement:initial.lcp?.tag??null,lcpUrl:initial.lcp?.url??null,cls:initial.cls,fcpMs:initial.fcp,observedInteractionMaxMs:durations.size?Math.max(...durations.values()):null,interactionCount:durations.size,longTaskCount:interaction.longTasks.length,resourceBytes,largestResources:initial.resources.sort((a,b)=>b.transfer-a.transfer).slice(0,5),supported:initial.supported}));
   assert.deepEqual(errors,[],'Unhandled browser errors in '+scenario.name);
   assert.ok(initial.supported.includes('layout-shift'),'Layout shift observer unavailable');
   assert.ok(initial.supported.includes('largest-contentful-paint'),'LCP observer unavailable');
   // Deterministic asset checks, independent of runner timing variation.
   assert.ok(!initial.resources.some(r=>/\/fonts\/(dm-sans|outfit)\.ttf$/.test(r.path)),'Legacy font transferred');
   if(scenario.route==='atlas'){assert.equal(initial.resources.filter(r=>r.path==='/maps/azeroth-approved-v230-optimized.webp'&&r.transfer>0).length,1,'Expected a single optimized world map transfer');assert.ok(!initial.resources.some(r=>['/maps/azeroth-approved-v230.png','/maps/azeroth-approved-v230.webp'].includes(r.path)),'Legacy world map transferred');}
   if(scenario.faction==='horde'){assert.ok(initial.resources.some(r=>r.path===(scenario.width<=750?'/assets/horde-castle-mobile.webp':'/assets/horde-castle-desktop.webp')&&r.transfer>0),'Optimized Horde artwork missing');assert.ok(!initial.resources.some(r=>['/assets/horde-castle.png','/assets/horde-castle.webp'].includes(r.path)),'Legacy Horde artwork transferred');}
   // Report timing only: local results are not field CWV.
  }finally{await context.close()}
 }
}finally{await browser.close()}
