import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
const base=process.env.EVERPATH_BROWSER_URL||'http://127.0.0.1:4173';
const widths=[320,375,768,1024,1440,1920];
const labels={en:'Home',tr:'Ana sayfa',de:'Startseite'};
const hero={en:'What will you do in Azeroth today?',tr:'Bugün Azeroth’ta ne yapmak istiyorsun?',de:'Was möchtest du heute in Azeroth tun?'};
const errors=[];
try{
 for(const width of widths)for(const language of ['en','tr','de'])for(const faction of ['alliance','horde']){
  const context=await browser.newContext({viewport:{width,height:900}});
  try{
   await context.addInitScript(({language,faction})=>{if(!localStorage.getItem('everpath:language'))localStorage.setItem('everpath:language',language);if(!localStorage.getItem('everpath:faction'))localStorage.setItem('everpath:faction',faction)},{language,faction});
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push({width,language,faction,error:e.message}));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const select=page.locator('.ep-language-select');
   await select.waitFor({state:'attached',timeout:15000});
   assert.equal(await select.inputValue(),language);
   assert.equal(await page.locator('html').getAttribute('lang'),language);
   assert.equal(await page.locator('html').getAttribute('data-faction'),faction);
   assert.ok((await page.locator('h1').innerText()).includes(hero[language]));
   const nav=page.locator('.desktop-nav');
   if(!(await nav.isVisible())){await page.locator('.menu-btn').click();assert.ok((await page.locator('.mobile-nav').innerText()).includes(labels[language]));await page.locator('.menu-btn').click();}
   else assert.ok((await nav.innerText()).includes(labels[language]));
   const beforeErrors=errors.length;
   const metrics=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth,header:document.querySelector('.ep-header-inner')?.scrollWidth,headerClient:document.querySelector('.ep-header-inner')?.clientWidth}));
   if(metrics.document>metrics.viewport+2||metrics.header>metrics.headerClient+2)errors.push({width,language,faction,overflow:metrics});
   if(width===375||width===1440){
    await page.goto(base+'/#/atlas?mode=gathering&zone=Ashenvale&profession=fishing&skill=425',{waitUntil:'domcontentloaded'});
    const profession=page.locator('select[aria-label="Atlas gathering profession"]');
    await profession.waitFor({timeout:15000});
    const skill=page.locator('input[aria-label="Your gathering skill"]');
    assert.equal(await profession.inputValue(),'fishing');
    assert.equal(await skill.inputValue(),'425');
    assert.equal(await skill.getAttribute('max'),'425');
    for(const p of ['herbalism','mining','skinning','fishing']){
     await profession.selectOption(p);
     assert.equal(await skill.getAttribute('max'),p==='fishing'?'425':'300');
     assert.ok(Number(await skill.inputValue())<=Number(await skill.getAttribute('max')));
     await page.waitForFunction(p=>new URLSearchParams(location.hash.split('?')[1]).get('profession')===p,p);
    }
    await page.locator('select[aria-label="Atlas zone"]').selectOption('Teldrassil');
    await page.waitForFunction(()=>new URLSearchParams(location.hash.split('?')[1]).get('zone')==='Teldrassil');
    await page.goto(base,{waitUntil:'domcontentloaded'});await select.waitFor({state:'attached'});
   }
   if(width===1440&&faction==='alliance'){
    const next=language==='en'?'tr':language==='tr'?'de':'en';
    if(await select.isVisible())await select.selectOption(next);
    else {await page.locator('.menu-btn').click();await page.locator('.ep-mobile-language-tabs').getByRole('button',{name:next.toUpperCase(),exact:true}).click();if(await page.locator('.menu-btn').getAttribute('aria-expanded')==='true')await page.locator('.menu-btn').click();}
    await page.waitForFunction(v=>document.documentElement.lang===v,next);
    assert.ok((await page.locator('h1').innerText()).includes(hero[next]));
    assert.equal(await page.evaluate(()=>localStorage.getItem('everpath:language')),next);
    await page.reload({waitUntil:'domcontentloaded'});
    await select.waitFor({state:'attached'});assert.equal(await select.inputValue(),next);
    const opposite=page.locator('.faction-option[aria-pressed="false"]').first();
    if(await opposite.isVisible())await opposite.click();else{await page.locator('.menu-btn').click();await page.locator('.ep-mobile-faction-tabs button[data-theme="horde"]').click();}
    await page.waitForFunction(()=>document.documentElement.dataset.faction==='horde');
    await page.reload({waitUntil:'domcontentloaded'});await select.waitFor({state:'attached'});assert.equal(await page.locator('html').getAttribute('data-faction'),'horde');
    for(const route of ['professions','mounts','auction','story']){
     await page.goto(base+'/#/'+route,{waitUntil:'domcontentloaded'});
     await page.locator('main h1').waitFor({timeout:15000});
    }
   }
   console.log(errors.length===beforeErrors?'PASS':'FAIL',width,language,faction,JSON.stringify(metrics));
  }catch(e){errors.push({width,language,faction,error:e.message})}finally{await context.close()}
 }
 // Verify real guide links using Vite's physical HTML files; clean URLs require Vercel preview.
 for(const language of ['tr','en','de']){
  const context=await browser.newContext({viewport:{width:375,height:812}});
  try{
   await context.addInitScript(({language})=>{if(!localStorage.getItem('everpath:language'))localStorage.setItem('everpath:language',language==='en'?'de':'en')},{language});
   await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push({test:'guide-language',language,error:e.message}));
   for(const topic of ['atlas','professions','mounts','auction','story']){
    await page.goto(base+'/'+language+'/'+topic+'.html',{waitUntil:'domcontentloaded'});
    assert.equal(await page.locator('html').getAttribute('lang'),language);
    const link=page.locator('a[href="/?lang='+language+'#/'+topic+'"]');
    assert.equal(await link.count(),1);
    await link.click();
    await page.locator('.ep-language-select').waitFor({state:'attached',timeout:15000});
    await page.waitForFunction(l=>document.documentElement.lang===l&&localStorage.getItem('everpath:language')===l&&!new URLSearchParams(location.search).has('lang'),language);
    assert.equal(await page.locator('.ep-language-select').inputValue(),language);
    assert.equal(new URL(page.url()).hash.split('?')[0],'#/'+topic);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('.ep-language-select').waitFor({state:'attached',timeout:15000});
    assert.equal(await page.locator('.ep-language-select').inputValue(),language);
    console.log('PASS guide-language',language,topic);
   }
   await page.goto(base+'/?lang=invalid#/story',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(l=>document.documentElement.lang===l&&!new URLSearchParams(location.search).has('lang'),language);
   assert.equal(await page.locator('.ep-language-select').inputValue(),language);
  }catch(e){errors.push({test:'guide-language',language,error:e.message})}finally{await context.close()}
 }
 // Keyboard-only interaction checks for the global search and mobile navigation.
 for(const width of [375,1920]){
  const context=await browser.newContext({viewport:{width,height:900}});
  try{
   await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push({test:'keyboard',width,error:e.message}));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await page.locator('.ep-language-select').waitFor({state:'attached'});
   const trigger=page.locator(width===375?'#ep-menu-toggle':'.ep-header-search');
   await trigger.waitFor({state:'visible'});
   await trigger.focus();
   await page.keyboard.press('Enter');
   if(width===375){const mobileSearch=page.locator('.ep-mobile-search');await mobileSearch.waitFor();await mobileSearch.focus();await page.keyboard.press('Enter');}
   const dialog=page.locator('.ep-global-search');
   const input=dialog.locator('input');
   await input.waitFor();
   await page.waitForFunction(()=>document.activeElement===document.querySelector('.ep-global-search input'));
   assert.equal(await page.evaluate(()=>document.body.style.overflow),'hidden');
   await page.keyboard.press('Shift+Tab');
   assert.equal(await dialog.locator('[role="option"]').last().evaluate(e=>e===document.activeElement),true);
   await page.keyboard.press('Tab');
   assert.equal(await input.evaluate(e=>e===document.activeElement),true);
   await page.keyboard.press('Escape');
   await dialog.waitFor({state:'detached'});
   await page.waitForFunction(selector=>document.activeElement===document.querySelector(selector),width===375?'#ep-menu-toggle':'.ep-header-search');
   assert.notEqual(await page.evaluate(()=>document.body.style.overflow),'hidden');
   await page.keyboard.press('Control+k');
   await input.waitFor();
   await page.waitForFunction(()=>document.activeElement===document.querySelector('.ep-global-search input'));
   await page.keyboard.press('ArrowDown');
   assert.equal(await dialog.locator('[role="option"]').nth(1).getAttribute('aria-selected'),'true');
   assert.equal(await input.getAttribute('aria-activedescendant'),await dialog.locator('[role="option"]').nth(1).getAttribute('id'));
   assert.equal(await dialog.locator('[role="option"]').filter({hasText:'Auction House'}).count(),1);
   await page.keyboard.press('Enter');
   await dialog.waitFor({state:'detached'});
   await page.waitForFunction(()=>location.hash==='#/professions');
   if(width===375){
    const menu=page.locator('#ep-menu-toggle');
    await menu.focus();await page.keyboard.press('Enter');
    await page.locator('#ep-mobile-menu').waitFor();
    assert.equal(await menu.getAttribute('aria-expanded'),'true');
    await page.keyboard.press('Escape');
    await page.locator('#ep-mobile-menu').waitFor({state:'detached'});
    assert.equal(await menu.getAttribute('aria-expanded'),'false');
    assert.equal(await menu.evaluate(e=>e===document.activeElement),true);
   }
   console.log('PASS keyboard navigation',width);
  }catch(e){errors.push({test:'keyboard',width,error:e.message})}finally{await context.close()}
 }
 // Reduced motion is opt-in via the browser; normal presentation is unchanged.
 const reduced=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 try{
  const page=await reduced.newPage();await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('.ep-language-select').waitFor({state:'attached'});
  assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
  assert.ok(await page.locator('.brand-button').evaluate(e=>parseFloat(getComputedStyle(e).transitionDuration)<=0.001));
  assert.equal(await page.locator('html').evaluate(e=>getComputedStyle(e).scrollBehavior),'auto');
  console.log('PASS reduced motion');
 }catch(e){errors.push({test:'reduced-motion',error:e.message})}finally{await reduced.close()}
 // World map tooltips remain keyboard dismissible and exclusive.
 const tooltipContext=await browser.newContext({viewport:{width:1920,height:1000}});
 try{
  await tooltipContext.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  const page=await tooltipContext.newPage();await page.goto(base+'/#/atlas',{waitUntil:'domcontentloaded'});
  const pins=page.locator('.ep-world-region-pin');await pins.first().waitFor({timeout:20000});
  await pins.first().focus();assert.equal(await pins.first().getAttribute('data-tooltip-open'),'true');
  await page.keyboard.press('Escape');assert.equal(await pins.first().getAttribute('data-tooltip-open'),'false');
  await pins.nth(1).focus();assert.equal(await pins.nth(1).getAttribute('data-tooltip-open'),'true');
  assert.equal(await page.locator('.ep-world-region-pin[data-tooltip-open="true"]').count(),1);
  assert.equal(await pins.nth(1).getAttribute('title'),null);
  await pins.first().dispatchEvent('pointerover',{pointerType:'mouse',bubbles:true});
  await pins.first().locator('xpath=.').waitFor({state:'visible'});
  await page.waitForFunction(()=>document.querySelector('.ep-world-region-pin')?.getAttribute('data-tooltip-open')==='true');
  assert.equal(await page.locator('.ep-world-region-pin[data-tooltip-open="true"]').count(),1);
  await pins.nth(2).focus();
  await page.waitForFunction(()=>document.querySelectorAll('.ep-world-region-pin')[2]?.getAttribute('data-tooltip-open')==='true');
  assert.equal(await page.locator('.ep-world-region-pin[data-tooltip-open="true"]').count(),1);
  assert.equal(await pins.first().getAttribute('data-tooltip-open'),'false');
  await page.keyboard.press('Escape');
  assert.equal(await pins.nth(2).getAttribute('data-tooltip-open'),'false');
  await pins.first().dispatchEvent('pointerover',{pointerType:'touch',bubbles:true});
  assert.equal(await pins.first().getAttribute('data-tooltip-open'),'false');
  console.log('PASS world map tooltip keyboard, pointer transition and touch hover suppression');
 }catch(e){errors.push({test:'world-tooltip',error:e.message})}finally{await tooltipContext.close()}
 // Isolated Atlas state and request-count regression; no live provider quota is used.
 const atlasContext=await browser.newContext({viewport:{width:1440,height:900}});
 try{
  let requests=0,reply='error',release;
  const gate=new Promise(resolve=>{release=resolve});
  await atlasContext.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  await atlasContext.route('**/__everpath/instances',async route=>{
   requests++;
   if(requests===1)await gate;
   const instance={id:990001,name:'QA Instance',kind:'dungeon',zone:'Teldrassil',minLevel:10,maxLevel:20,capacity:5,bosses:[],source:'QA fixture',sourceUrl:'https://foreverdb.net/'};
   await route.fulfill({status:reply==='error'?503:200,contentType:'application/json',body:JSON.stringify(reply==='error'?{error:'Fixture unavailable'}:{instances:reply==='ready'?[instance]:[],partial:reply==='partial',status:reply==='partial'?'saved-reference':'live'})});
  });
  const page=await atlasContext.newPage();
  await page.goto(base+'/#/atlas?mode=instances&zone=Teldrassil',{waitUntil:'domcontentloaded'});
  const results=page.locator('.ep-explore-results');
  const state=async expected=>{await page.waitForFunction(s=>document.querySelector('.ep-explore-results')?.getAttribute('data-results-state')===s,expected);assert.equal(await results.getAttribute('aria-busy'),String(expected==='loading'))};
  await state('loading');release();await state('error');
  reply='empty';await results.getByRole('button',{name:'Retry lookup'}).click();await state('empty');
  // Explicit reload starts a new request; filters on the same catalog must not.
  reply='partial';await page.reload({waitUntil:'domcontentloaded'});await state('partial');
  reply='ready';await page.reload({waitUntil:'domcontentloaded'});await state('ready');
  assert.equal(await results.getByRole('button',{name:/QA Instance/}).count(),1);
  const before=requests;
  await page.locator('select[aria-label="Instance type"]').selectOption('raid');await state('empty');
  await results.getByRole('button',{name:'Clear filters'}).click();await state('ready');
  await page.locator('select[aria-label="Atlas zone"]').selectOption('Durotar');
  await page.waitForFunction(()=>new URLSearchParams(location.hash.split('?')[1]).get('zone')==='Durotar');
  await page.waitForTimeout(250);
  assert.equal(requests,before,'Local instance filters must not refetch the catalog');
  assert.equal(requests,4);
  await page.locator('select[aria-label="Atlas zone"]').selectOption('Teldrassil');
  const record=results.getByRole('button',{name:/QA Instance/});await record.click();
  await page.waitForFunction(()=>new URLSearchParams(location.hash.split('?')[1]).get('id')==='instance:990001');
  await page.reload({waitUntil:'domcontentloaded'});await state('ready');
  await page.waitForFunction(()=>document.querySelector('.ep-explore-results button.is-selected')?.textContent.includes('QA Instance'));
  assert.equal(await record.getAttribute('aria-pressed'),'true');
  await page.locator('select[aria-label="Instance type"]').selectOption('raid');await state('empty');
  await page.waitForFunction(()=>!new URLSearchParams(location.hash.split('?')[1]).has('id'));
  assert.equal(requests,5);
  console.log('PASS atlas data states, request count and selection restoration',requests);
 }catch(e){errors.push({test:'atlas-data-states',error:e.message})}finally{await atlasContext.close()}

 // Travel and journal browser regressions use isolated fixtures, never live upstream calls.
 const journeyContext=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 try{
  await journeyContext.addInitScript(()=>{localStorage.setItem('everpath:language','en');localStorage.setItem('everpath:faction','alliance')});
  const stops=[{id:'qa-a',name:'QA Harbor',zone:'Teldrassil'},{id:'qa-b',name:'QA Destination',zone:'Darkshore'}];
  const fixture={nodes:[],portals:[{id:1,destination:'QA Portal',requiredLevel:20}],services:[{id:'qa-ship',kind:'ship',side:'alliance',stops,legs:[{from:'qa-a',to:'qa-b'}],cyclic:false,availability:'client-reference',vehicleName:null,boarding:{}}]};
  let requests=0;
  await journeyContext.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  await journeyContext.route('**/__everpath/**',route=>route.fulfill({status:503,contentType:'application/json',body:'{"error":"QA isolated"}'}));
  await journeyContext.route('**/__everpath/travel',route=>{requests++;assert.equal(route.request().method(),'POST');return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(fixture)})});
  const page=await journeyContext.newPage();
  page.on('pageerror',e=>errors.push({test:'travel-journal',error:e.message}));
  await page.goto(base+'/#/atlas?mode=travel&zone=Teldrassil&travelKind=ship&departure=all',{waitUntil:'domcontentloaded'});
  const travel=page.locator('.ep-travel-network');
  const departure=travel.getByRole('combobox',{name:'Departure point'});
  await travel.getByRole('heading',{name:'QA Destination'}).waitFor();
  await departure.selectOption('qa-a');
  await page.waitForFunction(()=>new URLSearchParams(location.hash.split('?')[1]).get('departure')==='qa-a');
  const filter=travel.getByRole('searchbox',{name:'Filter destinations'});
  await filter.fill('not present');await travel.getByText('No matching departures',{exact:false}).waitFor();
  await filter.fill('QA Destination');await travel.getByRole('heading',{name:'QA Destination'}).waitFor();
  await travel.getByRole('combobox',{name:'Travel faction'}).selectOption('horde');
  await travel.getByRole('heading',{name:'QA Destination'}).waitFor({state:'detached'});
  await travel.getByRole('button',{name:'Mage portals'}).click();await travel.getByText('QA Portal',{exact:true}).waitFor();
  assert.equal(requests,1,'Transport filters must not refetch catalog');
  await page.reload({waitUntil:'domcontentloaded'});await travel.getByText('QA Portal',{exact:true}).waitFor();
  assert.equal(requests,2);
  await page.goto(base+'/#/atlas?mode=quests&zone=Teldrassil&view=journal',{waitUntil:'domcontentloaded'});
  const results=page.locator('.ep-explore-results');
  await results.getByText('Your journal is quiet.').waitFor();
  const entry={id:'zone:Teldrassil',kind:'zone',name:'Teldrassil',zone:'Teldrassil',note:'QA original',status:'planned'};
  const importEntries=async entries=>page.locator('input[type=file][accept="application/json,.json"]').setInputFiles({name:'journal.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'everpath-field-journal',version:1,entries}))});
  await importEntries([entry]);
  await results.getByRole('button',{name:/Teldrassil/}).click();
  const notes=page.getByRole('textbox',{name:'Your RP / field notes'});
  await notes.fill('QA retained note');
  await page.getByRole('checkbox',{name:'Visited / completed · my record'}).check();
  await page.reload({waitUntil:'domcontentloaded'});
  await notes.waitFor();assert.equal(await notes.inputValue(),'QA retained note');
  assert.equal(await page.getByRole('checkbox',{name:'Visited / completed · my record'}).isChecked(),true);
  await importEntries([{...entry,note:'must not overwrite'}]);
  await page.getByText('Journal merged. Existing notes were kept.').waitFor();
  assert.equal(await notes.inputValue(),'QA retained note');
  const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Export',exact:true}).click();
  const download=await downloadPromise;assert.equal(download.suggestedFilename(),'everpath-field-journal.json');
  await page.getByRole('button',{name:'Remove from journal'}).click();
  await results.getByText('Your journal is quiet.').waitFor();
  await page.reload({waitUntil:'domcontentloaded'});await results.getByText('Your journal is quiet.').waitFor();
  console.log('PASS travel filters, reload and journal persistence');
 }catch(e){errors.push({test:'travel-journal',error:e.message})}finally{await journeyContext.close()}

 // Localized Atlas labels and journal error recovery, using no external network.
 const localeCases={
  en:{empty:'Your journal is quiet.',notes:'Your RP / field notes',remove:'Remove from journal',invalid:'Could not import this file.',raid:'Raids',trainer:'Alchemy'},
  tr:{empty:'Saha günlüğün henüz boş.',notes:'RP / saha notların',remove:'Günlükten sil',invalid:'Bu dosya içe aktarılamadı.',raid:'Baskınlar',trainer:'Simyacılık'},
  de:{empty:'Dein Feldtagebuch ist noch leer.',notes:'Deine RP- / Feldnotizen',remove:'Aus dem Tagebuch entfernen',invalid:'Diese Datei konnte nicht importiert werden.',raid:'Schlachtzüge',trainer:'Alchemie'}
 };
 for(const [language,labels] of Object.entries(localeCases))for(const width of [375,1440]){
  const context=await browser.newContext({viewport:{width,height:900}});
  try{
   await context.addInitScript(({language})=>{localStorage.setItem('everpath:language',language);localStorage.setItem('everpath:faction','alliance')},{language});
   await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
   await context.route('**/__everpath/**',route=>route.fulfill({status:503,contentType:'application/json',body:'{"error":"QA isolated"}'}));
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push({test:'localized-atlas',language,width,error:e.message}));
   const overflow=async()=>{const size=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert.ok(size.scroll<=size.width+2,JSON.stringify(size))};
   await page.goto(base+'/#/atlas?mode=instances&zone=Teldrassil',{waitUntil:'domcontentloaded'});
   const instance=page.locator('select[aria-label="Instance type"]');
   await instance.waitFor();assert.equal(await instance.locator('option[value="raid"]').textContent(),labels.raid);
   await instance.selectOption('raid');
   await page.waitForFunction(()=>new URLSearchParams(location.hash.split('?')[1]).get('type')==='raid');
   await overflow();
   await page.goto(base+'/#/atlas?mode=trainers&zone=Teldrassil',{waitUntil:'domcontentloaded'});
   const trainer=page.locator('select[aria-label="Training profession"]');
   await trainer.waitFor();assert.equal(await trainer.locator('option[value="alchemy"]').textContent(),labels.trainer);
   await overflow();
   await page.goto(base+'/#/atlas?mode=quests&zone=Teldrassil&view=journal',{waitUntil:'domcontentloaded'});
   const results=page.locator('.ep-explore-results');
   await results.getByText(labels.empty,{exact:true}).waitFor();
   const upload=page.locator('input[type=file][accept="application/json,.json"]');
   const entry={id:'zone:Teldrassil',kind:'zone',name:'Teldrassil',zone:'Teldrassil',note:'QA note',status:'planned'};
   await upload.setInputFiles({name:'journal.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'everpath-field-journal',version:1,entries:[entry]}))});
   await results.getByRole('button',{name:/Teldrassil/}).click();
   const notes=page.getByRole('textbox',{name:labels.notes,exact:true});
   await notes.waitFor();assert.equal(await notes.inputValue(),'QA note');
   await upload.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{invalid')});
   await page.getByText(labels.invalid,{exact:true}).waitFor();
   assert.equal(await notes.inputValue(),'QA note');
   await overflow();
   await page.getByRole('button',{name:labels.remove,exact:true}).click();
   await results.getByText(labels.empty,{exact:true}).waitFor();
   console.log('PASS localized atlas and journal',language,width);
  }catch(e){errors.push({test:'localized-atlas',language,width,error:e.message})}finally{await context.close()}
 }

 // Use the actual server handler and bundled travel records instead of a synthetic travel fixture.
 for(const width of [375,1440]){
  const context=await browser.newContext({viewport:{width,height:900}});
  try{
   const {createServerHandler}=await import('./server-handler.mjs');
   const {createServerRoutes}=await import('./server-routes.mjs');
   const handle=createServerHandler({env:{},createRoutes:()=>createServerRoutes({env:{},fetchImpl:async()=>{throw Error('Unexpected upstream request')}})});
   await context.addInitScript(()=>{localStorage.setItem('everpath:language','en');localStorage.setItem('everpath:faction','alliance')});
   await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
   await context.route('**/__everpath/**',route=>route.fulfill({status:503,contentType:'application/json',body:'{"error":"QA isolated"}'}));
   let requests=0;
   await context.route('**/__everpath/travel',async route=>{
    const req=route.request();assert.equal(req.method(),'POST');requests++;
    const response=await handle(new Request(req.url(),{method:req.method(),headers:{Origin:new URL(base).origin,'Content-Type':'application/json'},body:req.postData()}));
    await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()});
   });
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push({test:'real-travel',width,error:e.message}));
   await page.goto(base+'/#/atlas?mode=travel&zone=Stormwind%20City&travelKind=flight',{waitUntil:'domcontentloaded'});
   const travel=page.locator('.ep-travel-network');
   await travel.getByRole('combobox',{name:'Flight faction'}).waitFor();
   assert.ok(await travel.getByRole('combobox',{name:'Flight region'}).locator('option').count()>10);
   await travel.getByRole('combobox',{name:'Flight faction'}).selectOption('horde');
   assert.equal(await travel.getByRole('combobox',{name:'Flight faction'}).inputValue(),'horde');
   for(const name of ['Ships & ferries','Zeppelins & airships','Tram']){
    await travel.getByRole('button',{name,exact:true}).click();
    await travel.getByRole('combobox',{name:'Travel faction'}).selectOption('all');
    await travel.getByRole('combobox',{name:'Departure point'}).selectOption('all');
    await travel.locator('.ep-travel-card').first().waitFor();
    assert.ok(await travel.locator('.ep-travel-card').count()>0);
   }
   await travel.getByRole('button',{name:'Mage portals',exact:true}).click();
   await travel.locator('.ep-travel-portals li').first().waitFor();
   assert.equal(await travel.locator('.ep-travel-portals li').count(),4);
   assert.equal(requests,1,'Switching transport tabs should not refetch the catalog');
   await page.reload({waitUntil:'domcontentloaded'});
   await travel.locator('.ep-travel-portals li').first().waitFor();
   assert.equal(requests,2);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   console.log('PASS real travel catalog browser',width);
  }catch(e){errors.push({test:'real-travel',width,error:e.message})}finally{await context.close()}
 }

 // Addon evidence must render separately from the global travel catalogue in all languages.
 for(const [language,label] of Object.entries({en:'Everpath Flight · observed connections',tr:'Everpath Flight · gözlemlenen bağlantılar',de:'Everpath Flight · beobachtete Verbindungen'}))for(const width of [375,1440]){
  const context=await browser.newContext({viewport:{width,height:900}});
  try{
   const {travelData}=await import('./world-data.mjs');
   const fixture={...travelData({}),addonFlightSnapshots:{partial:true,source:'first-party-addon',records:[{nodeId:6,npcId:1573,npcName:'Gryth Thurden',zone:'Ironforge',build:'71346',observedAt:1797094784,faction:'Alliance',destinations:[{nodeId:2,connection:'direct',legs:[{fromNodeId:6,toNodeId:2}],observedCostCopper:45}]}]}};
   await context.addInitScript(language=>{localStorage.setItem('everpath:language',language);localStorage.setItem('everpath:faction','alliance')},language);
   await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
   let requests=0;
   await context.route('**/__everpath/travel',route=>{requests++;return route.fulfill({json:fixture})});
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push({test:'addon-flight-panel',language,width,error:e.message}));
   await page.goto(base+'/#/atlas?mode=travel&zone=Ironforge&travelKind=flight&travelFaction=alliance',{waitUntil:'domcontentloaded'});
   const summary=page.getByText(label,{exact:true});await summary.waitFor();await summary.click();
   const panel=summary.locator('..');
   await panel.getByText(/Gryth Thurden · Ironforge · Alliance/).click();
   await panel.getByText(/0g 0s 45c/).waitFor();
   assert.ok(await panel.getByText(/Build 71346/).isVisible());
   await page.getByRole('combobox',{name:{en:'Flight faction',tr:'Uçuş tarafı',de:'Flugfraktion'}[language],exact:true}).selectOption('horde');
   await panel.getByText(/Gryth Thurden · Ironforge · Alliance/).waitFor({state:'detached'});
   await page.getByRole('combobox',{name:{en:'Flight faction',tr:'Uçuş tarafı',de:'Flugfraktion'}[language],exact:true}).selectOption('alliance');
   await panel.getByText(/Gryth Thurden · Ironforge · Alliance/).waitFor();
   assert.equal(requests,1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   console.log('PASS addon flight evidence',language,width);
  }catch(e){errors.push({test:'addon-flight-panel',language,width,error:e.message})}finally{await context.close()}
 }

 // Measure actual computed colors on opaque Atlas surfaces, and mobile interaction sizes.
 for(const faction of ['alliance','horde'])for(const touch of [false,true]){
  const context=await browser.newContext({viewport:{width:touch?375:1440,height:900},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  try{
   await context.addInitScript(({faction})=>{localStorage.setItem('everpath:language','en');localStorage.setItem('everpath:faction',faction)},{faction});
   await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
   await context.route('**/__everpath/**',route=>route.fulfill({status:503,contentType:'application/json',body:'{"error":"QA isolated"}'}));
   const page=await context.newPage();
   await page.goto(base+'/#/atlas?mode=instances&zone=Teldrassil',{waitUntil:'domcontentloaded'});
   const select=page.locator('select[aria-label="Instance type"]');
   await select.waitFor();
   assert.equal(await page.locator('html').getAttribute('data-faction'),faction);
   const measurements=await page.evaluate(()=>{
    const parse=s=>{const m=s.match(/^rgba?\(([^)]+)\)$/);if(!m)throw Error('Unsupported computed color: '+s);const values=m[1].split(/[,\s/]+/).filter(Boolean).map(Number);return [values[0],values[1],values[2],values[3]??1]};
    const blend=(fg,bg)=>{const a=fg[3]+bg[3]*(1-fg[3]);if(a===0)return [0,0,0,0];return [0,1,2].map(i=>(fg[i]*fg[3]+bg[i]*bg[3]*(1-fg[3]))/a).concat(a)};
    const lum=c=>c.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
    return ['.ep-explore-heading p','.ep-explore-heading h1','.ep-explore-heading small','select[aria-label="Instance type"]','.ep-explore-modes button[aria-pressed="true"]'].map(selector=>{
     const el=document.querySelector(selector);if(!el)throw Error('Missing contrast target '+selector);
     let bg=[0,0,0,0],node=el;
     while(node&&bg[3]<.999){const style=getComputedStyle(node);if(style.backgroundImage!=='none')return {selector,ratio:null,reason:'Non-solid surface requires visual/pixel review'};bg=blend(bg,parse(style.backgroundColor));node=node.parentElement}
     if(bg[3]<.999)throw Error('Non-opaque contrast surface '+selector);
     const fg=blend(parse(getComputedStyle(el).color),bg),a=lum(fg),b=lum(bg);
     return {selector,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)}
    })
   });
   console.log('CONTRAST',faction,touch,JSON.stringify(measurements));
   assert.ok(measurements.filter(m=>Number.isFinite(m.ratio)).length>=3,'Insufficient solid contrast targets');
   for(const m of measurements)if(m.ratio!==null)assert.ok(Number.isFinite(m.ratio)&&m.ratio>=4.5,m.selector+' contrast '+m.ratio);else console.log('MANUAL CONTRAST REVIEW',faction,touch,m.selector,m.reason);
   if(touch){
    assert.equal(await page.evaluate(()=>matchMedia('(pointer: coarse)').matches),true);
    assert.ok((await select.boundingBox()).height>=44);
    const check=page.locator('.ep-explore .ep-atlas-check input[type=checkbox]').first();
    await check.waitFor();const size=await check.boundingBox();assert.ok(size.width>=24&&size.height>=24);
   }else{
    await page.keyboard.press('Tab');await select.focus();
    const ring=await select.evaluate(el=>{const s=getComputedStyle(el);return {visible:el.matches(':focus-visible'),width:parseFloat(s.outlineWidth),style:s.outlineStyle}});
    assert.ok(ring.visible&&ring.width>=2&&ring.style!=='none',JSON.stringify(ring));
   }
   console.log('PASS atlas contrast and interaction sizing',faction,touch);
  }catch(e){errors.push({test:'atlas-accessibility',faction,touch,error:e.message})}finally{await context.close()}
 }
}finally{await browser.close()}
if(errors.length){console.error(JSON.stringify(errors,null,2));process.exitCode=1}
