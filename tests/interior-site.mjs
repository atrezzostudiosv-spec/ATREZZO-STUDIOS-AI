import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const root=process.env.QA_ROOT||'https://atrezzostudiosv-spec.github.io/ATREZZO-STUDIOS-AI/public/preview/v08/site/';
const out=process.env.QA_OUTPUT||'evidence';await mkdir(out,{recursive:true});
const browserName=process.env.QA_BROWSER||'chromium',width=Number(process.env.QA_WIDTH||1440),lang=process.env.QA_LANG||'en';
const routes=lang==='en'?['websites','express-websites','work','studio','contact','privacy','legal']:['diseno-web','web-express','portfolio','estudio','contacto','privacidad','aviso-legal'];
const browser=await (browserName==='webkit'?webkit:chromium).launch(browserName==='chromium'?{args:['--disable-dev-shm-usage']}: {});
let live=false;for(let i=0;i<36;i++){try{const r=await fetch(root+lang+'/'+routes[0]+'/?qa='+process.env.GITHUB_SHA+'&attempt='+i,{cache:'no-store',signal:AbortSignal.timeout(10000)});if(r.ok&&(await r.text()).includes('interior.css?v=2')){live=true;break}}catch{}await new Promise(r=>setTimeout(r,5000))}assert(live,'Interior preview not deployed');
try{
 for(const mode of ['normal','reduced','nojs']){
  const ctx=await browser.newContext({viewport:{width,height:width===375?812:900},reducedMotion:mode==='reduced'?'reduce':'no-preference',javaScriptEnabled:mode!=='nojs'});
  const page=await ctx.newPage();let errors=[];page.on('pageerror',e=>errors.push(String(e)));
  for(const route of routes){
   errors=[];const url=root+lang+'/'+route+'/';const response=await page.goto(url+(route===routes[4]?'?interest=express':''),{waitUntil:'load',timeout:45000});assert.equal(response.status(),200);
   await page.evaluate(()=>document.fonts.ready);
   const audit=await page.evaluate(()=>({lang:document.documentElement.lang,h1:document.querySelectorAll('h1').length,heading:document.querySelector('h1')?.textContent,overflow:document.documentElement.scrollWidth>innerWidth+2,robots:document.querySelector('meta[name=robots]')?.content,links:[...document.querySelectorAll('a[href^="#"]')].map(a=>a.hash).filter(x=>!document.getElementById(x.slice(1))),font:document.fonts.check('700 48px Inter'),invalid:[...document.querySelectorAll('img')].some(i=>i.complete&&!i.naturalWidth)}));
   assert(audit.lang===lang&&audit.h1===1&&!audit.overflow&&audit.font&&!audit.invalid&&audit.robots.includes('noindex')&&audit.links.length===0,JSON.stringify({route,mode,audit}));
   assert(await page.locator('h1').isVisible());assert.deepEqual(errors,[]);
   if(route===routes[0]&&width>=768){const cols=await page.locator('#project-types .wrap').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length);assert.equal(cols,2);const steps=await page.locator('#process .step-rail').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length);assert.equal(steps,1)}
   if(route===routes[1]&&width>=768)assert.equal(await page.locator('.terms-copy').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),2);
   if(route===routes[2]){assert.equal(await page.locator('.case-plane').count(),0);assert.equal(await page.locator('.case-media img').count(),3);for(const img of await page.locator('.case-media img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(n=>n.decode());assert(await img.evaluate(n=>n.naturalWidth>0))}}
   if(route===routes[4]){assert.equal(await page.locator('.contact-grid #next-steps').count(),1);if(width>=1024)assert(await page.locator('.contact-next').evaluate(n=>n.getBoundingClientRect().right<=document.querySelector('.project-form').getBoundingClientRect().left+2))}
   if(route===routes[3]&&width>=768)assert.equal(await page.locator('#standard .wrap').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),2);
   if(route===routes[1]){const txt=await page.locator('main').innerText();assert(txt.includes(lang==='en'?'$399':'399 USD')&&!txt.includes('€'));const summary=page.locator('details summary').first();await summary.click();assert(await page.locator('details').first().evaluate(n=>n.open));}
   if(route===routes[2]){assert.equal(await page.locator('.case-entry').count(),5);assert(!(await page.locator('main').innerText()).includes('Premium Energy Solutions'));await page.locator('.case-detail summary').first().click();assert(await page.locator('.case-detail').first().evaluate(n=>n.open))}
   if(route===routes[4]){assert.equal(await page.locator('#project-form :is(input,select,textarea)').count(),9);assert(await page.locator('#project-form button').isDisabled());if(mode!=='nojs')assert.equal(await page.locator('#interest').inputValue(),'express')}
   if(mode!=='nojs'&&route===routes[0]){await page.locator('[data-azn1-menu-trigger]').click();await page.waitForFunction(()=>document.querySelector('[data-azn1-menu]').classList.contains('is-open'));await page.keyboard.press('Escape');await page.waitForFunction(()=>document.querySelector('[data-azn1-menu-trigger]').getAttribute('aria-expanded')==='false')}
   await page.screenshot({path:out+'/'+lang+'-'+mode+'-'+route+'.png',fullPage:true});
   console.log(JSON.stringify({browserName,width,lang,mode,route,heading:audit.heading}));
  }
  await ctx.close();
 }
}finally{await browser.close()}
