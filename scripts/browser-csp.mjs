import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.EVERPATH_BROWSER_URL||'http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 await context.addInitScript(()=>{
  window.__cspEvents=[];
  document.addEventListener('securitypolicyviolation',e=>window.__cspEvents.push({directive:e.effectiveDirective,disposition:e.disposition,blocked:e.blockedURI}));
  try{localStorage.setItem('everpath:faction','horde')}catch{}
 });
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const response=await page.goto(base,{waitUntil:'domcontentloaded'});
 const headers=response.headers();
 assert.ok(headers['content-security-policy']);
 assert.match(headers['content-security-policy'],/script-src-attr 'none'/);
 assert.equal(headers['x-content-type-options'],'nosniff');
 assert.equal(headers['x-frame-options'],'SAMEORIGIN');
 assert.equal(headers['strict-transport-security'],'max-age=31536000');
 assert.equal(headers['referrer-policy'],'strict-origin-when-cross-origin');
 assert.ok(headers['permissions-policy']);
 await page.locator('.ep-language-select').waitFor({state:'attached',timeout:15000});
 assert.equal(await page.locator('html').getAttribute('data-faction'),'horde');
 await page.evaluate(()=>{
  const s=document.createElement('script');s.textContent='window.__inlineExecuted=true';document.head.append(s);
  const b=document.createElement('button');b.setAttribute('onclick','window.__handlerExecuted=true');document.body.append(b);b.click();b.remove();
 });
 await page.waitForFunction(()=>window.__cspEvents.some(e=>e.directive==='script-src-elem'&&e.disposition==='enforce')&&window.__cspEvents.some(e=>e.directive==='script-src-attr'&&e.disposition==='enforce'));
 assert.equal(await page.evaluate(()=>Boolean(window.__inlineExecuted||window.__handlerExecuted)),false);
 console.log('PASS: CSP header, inline scripts and event handlers blocked');
 for(const route of ['atlas','professions','mounts','auction','story']){
  await page.goto(base+'/#/'+route,{waitUntil:'domcontentloaded'});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('main h1').waitFor({timeout:15000});
  const violations=await page.evaluate(()=>window.__cspEvents.filter(e=>e.disposition==='enforce'));
  assert.deepEqual(violations,[],'Unexpected CSP violations on '+route);
  console.log('PASS: '+route);
 }
 assert.deepEqual(errors,[]);
 await context.close();
}finally{await browser.close()}
