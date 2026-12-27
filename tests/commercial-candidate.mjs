import {createRequire} from 'node:module'; const {chromium}=createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.QA_BASE||'http://127.0.0.1:8765';
const out=process.env.QA_OUTPUT||'/tmp/atrezzo-commercial-qa';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let count=0; const failures=[];
try {
 for(const width of [375,768,1440]) for(const [lang,pages] of [['es',['','diseno-web','web-express','portfolio','estudio','contacto','aviso-legal','privacidad','portfolio/the-legacy-group-dfw','portfolio/print-dept-usa','portfolio/premium-energy-solutions','portfolio/advantage-roofing-solutions','portfolio/design-in-motion','portfolio/motion-lab']],['en',['','websites','express-websites','work','studio','contact','legal','privacy','work/the-legacy-group-dfw','work/print-dept-usa','work/premium-energy-solutions','work/advantage-roofing-solutions','work/design-in-motion','work/motion-lab']]]){
  const ctx=await browser.newContext({viewport:{width,height:850},reducedMotion:'reduce'});
  for(const slug of pages){
   const path=`/${lang}/${slug?slug+'/':''}`; const p=await ctx.newPage();const errors=[];const bad=[];
   p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)bad.push(`${r.status()} ${r.url()}`)});
   try{
    const r=await p.goto(base+path,{waitUntil:'load',timeout:45000});assert.equal(r.status(),200);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(100);
    const state=await p.evaluate(()=>({lang:document.documentElement.lang,overflow:document.documentElement.scrollWidth>innerWidth+3,headings:document.querySelectorAll('h1').length,links:[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(x=>x.startsWith('/ATREZZO-STUDIOS-AI/public/')||x.startsWith('#')&&x.length>1&&!document.getElementById(x.slice(1))),images:[...document.querySelectorAll('main img')].filter(x=>x.loading!=='lazy'&&(!x.complete||!x.naturalWidth)).map(x=>x.src)}));
    assert.equal(state.lang,lang);assert(!state.overflow,`overflow ${JSON.stringify(state)}`);assert(state.headings>=1);assert.deepEqual(state.links,[]);assert.deepEqual(state.images,[]);
    const accents=await p.evaluate(()=>[...document.querySelectorAll('#site-main :is(.atz-luminous,.luminous,.h07-accent)')].map(e=>{const c=getComputedStyle(e);return {text:e.textContent,color:c.color,fill:c.webkitTextFillColor,bg:c.backgroundImage}}));
    assert(accents.every(x=>x.color==='rgb(116, 54, 245)'&&x.fill==='rgb(116, 54, 245)'&&x.bg==='none'),JSON.stringify(accents));assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
    if(slug===''){const link=p.locator('.hero-contact-direct');assert(await link.isVisible());const box=await link.boundingBox();assert(box&&box.y+box.height<=850+2,'Hero contact link outside first viewport');assert.equal(await link.getAttribute('href'),`/${lang}/${pages[5]}/`);}
    if(slug===pages[3]){
      const ids=["the-legacy-group-dfw","print-dept-usa","premium-energy-solutions","advantage-roofing-solutions","design-in-motion","motion-lab"];assert.equal(await p.locator('.portfolio-slide').count(),6);
      assert.equal(await p.locator('main details.case-detail').count(),0);
      for(const id of ids){const el=p.locator('#'+id);assert.equal(await el.count(),1);const link=el.locator('a.portfolio-slide-link');assert.equal(await link.getAttribute('href'),`/${lang}/${pages[3]}/${id}/`);const box=await el.boundingBox();assert(box&&box.x>=-1&&Math.abs(box.width-width)<=3,'Slide must fill viewport width');const target=await ctx.request.get(base+await link.getAttribute('href'));assert.equal(target.status(),200);for(const img of await el.locator('img').all())await img.evaluate(async e=>{await e.decode()});}
    }
    if(slug.startsWith(pages[3]+'/')){assert.equal(await p.locator('main h1').count(),1);assert.equal(await p.locator('.portfolio-story-row').count(),3);assert.equal(await p.locator('.portfolio-back').getAttribute('href'),`/${lang}/${pages[3]}/`);const other=lang==='es'?'en':'es';const otherSlug=lang==='es'?'work':'portfolio';assert.equal(await p.locator('.language').getAttribute('href'),`/${other}/${otherSlug}/${slug.split('/')[1]}/`);assert.equal(await p.locator('.portfolio-attribution').count(),1);await p.screenshot({path:`${out}/${lang}-${slug.replace('/','-')}-${width}.png`,fullPage:true});}

    if(slug===pages[5]){assert.equal(await p.locator('form').count(),0);assert.equal(await p.locator('main a[href^="mailto:atrezzostudiosv@gmail.com?subject="]').count(),1);assert(await p.locator('main a[href^="mailto:atrezzostudiosv@gmail.com?subject="]').isVisible());}
    if(slug===''||slug===pages[3]||slug===pages[5])await p.screenshot({path:`${out}/${lang}-${slug||'home'}-${width}.png`,fullPage:slug!==''});
    count++;console.log('PASS',width,path);
   }catch(e){failures.push([width,path,String(e),bad,errors]);console.error('FAIL',width,path,e.message,bad,errors)}finally{await p.close()}
  }await ctx.close();
 }
 for(const lang of ['es','en']){
  const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'});const p=await ctx.newPage(),bad=[],errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)bad.push(`${r.status()} ${r.url()}`)});
  try{await p.goto(base+'/'+lang+'/',{waitUntil:'load',timeout:45000});await p.waitForTimeout(1500);await p.locator('#keyfacts-section').scrollIntoViewIfNeeded();await p.waitForTimeout(500);await p.locator('#websites').scrollIntoViewIfNeeded();await p.waitForTimeout(450);const chars=await p.evaluate(()=>[...document.querySelectorAll('#atz-services-heading .am-word:last-child .am-char')].map(e=>{const c=getComputedStyle(e);return [c.color,c.webkitTextFillColor,c.backgroundImage]}));assert(chars.length>0&&chars.every(x=>x[0]==='rgb(116, 54, 245)'&&x[1]==='rgb(116, 54, 245)'&&x[2]==='none'),JSON.stringify(chars));await p.screenshot({path:`${out}/${lang}-home-motion.png`});assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);count++;console.log('PASS',lang,'normal motion');}catch(e){failures.push([lang,'normal motion',String(e),bad,errors]);console.error('FAIL',lang,e.message,bad,errors)}finally{await ctx.close()}
 }

 // Regression from Rafael's screenshot: all five navigation links fit at wide/short/mobile viewports.
 for(const [width,height] of [[2048,1039],[1440,850],[1280,600],[1024,520],[768,650],[375,667],[390,844]]) for(const lang of ['es','en']) for(const slug of ['',lang==='es'?'portfolio/':'work/']){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});const p=await ctx.newPage();
  try{
   await p.goto(base+'/'+lang+'/'+slug,{waitUntil:'load',timeout:45000});await p.evaluate(()=>document.fonts.ready);
   const button=p.locator('[data-azn1-menu-trigger]');await button.click();
   await p.waitForFunction(()=>document.querySelector('[data-azn1-menu]').classList.contains('is-open'));
   const state=await p.evaluate(()=>{const panel=document.querySelector('.atz-nav-dialog-left'),rows=[...panel.querySelectorAll('[data-azn1-menu-link]')];return {count:rows.length,height:innerHeight,panelScroll:panel.scrollHeight-panel.clientHeight,rows:rows.map(a=>{const r=a.getBoundingClientRect(),t=a.querySelector('strong').getBoundingClientRect();return {text:a.textContent,top:r.top,bottom:r.bottom,left:r.left,right:r.right,textRight:t.right,textBottom:t.bottom}})}});
   assert.equal(state.count,5);assert(state.rows.every(r=>r.top>=-1&&r.bottom<=height+1&&r.left>=-1&&r.right<=width+1&&r.textBottom<=r.bottom+1&&r.textRight<=r.right+1),JSON.stringify(state));
   await p.screenshot({path:out+'/menu-'+lang+'-'+(slug?'interior':'home')+'-'+width+'x'+height+'.png'});
   await p.keyboard.press('Escape');assert.equal(await button.getAttribute('aria-expanded'),'false');count++;console.log('PASS menu',width,height,lang,slug||'home');
  }catch(e){failures.push([width,height,lang,slug,'menu',String(e)]);console.error('FAIL menu',width,height,lang,slug,e.message)}finally{await ctx.close()}
 }

 // Editorial hierarchy: the five home headings must stay compact and fully readable.
 for(const [width,height] of [[2048,1039],[1440,850],[768,850],[375,667]]) for(const lang of ['es','en']){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});const p=await ctx.newPage();
  try{
   await p.goto(base+'/'+lang+'/',{waitUntil:'load',timeout:45000});await p.evaluate(()=>document.fonts.ready);
   for(const [id,maxFont] of [['atz-services-heading',70],['h04-heading',86],['h05-title',88],['h06-title',74],['h07-title',140]]){
    const l=p.locator('#'+id);await l.scrollIntoViewIfNeeded();
    const h=await l.evaluate(e=>{const c=getComputedStyle(e),b=e.getBoundingClientRect();const r=document.createRange();r.selectNodeContents(e);return {font:parseFloat(c.fontSize),lh:parseFloat(c.lineHeight),b:{left:b.left,right:b.right,height:b.height},rects:[...r.getClientRects()].filter(x=>x.width>0&&x.height>0).map(x=>({left:x.left,right:x.right}))}});
    assert(h.font<=maxFont+.1 && h.lh/h.font<=1.02,JSON.stringify({id,h}));
    assert(h.rects.every(x=>x.left>=-1&&x.right<=width+1),JSON.stringify({id,h}));
    assert(h.b.height<=h.lh*(width>=1440?2.5:4.5)+3,JSON.stringify({id,h}));
    await p.screenshot({path:out+'/editorial-'+lang+'-'+id+'-'+width+'.png'});
   }
   assert.equal(await p.locator('#websites .h03-principles').isVisible(),false);
   assert.equal(await p.locator('#websites a[href="#method"]').count(),1);
   assert(await p.locator('#contact .h07-actions a[href="mailto:atrezzostudiosv@gmail.com"]').isVisible());
   const form=p.locator('#atz-contact-form');assert(await form.isVisible());assert.equal(await form.locator(':is(input,textarea,select)').count(),5);
   await form.scrollIntoViewIfNeeded();await p.screenshot({path:out+'/contact-panel-'+lang+'-'+width+'.png'});
   const fbox=await form.boundingBox();assert(fbox&&fbox.x>=0&&fbox.x+fbox.width<=width+1,'Form outside viewport');
   assert.equal(await form.evaluate(f=>f.checkValidity()),false);
   await form.locator('[name=name]').fill('QA Example');await form.locator('[name=email]').fill('qa@example.com');await form.locator('[name=company]').fill('Example Studio');
   await form.locator('[name=service]').selectOption({index:1});await form.locator('[name=message]').fill('Sample test only & no actual message.');
   assert.equal(await form.evaluate(f=>f.checkValidity()),true);
   await form.evaluate(f=>f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true})));
   const mailto=await form.getAttribute('action');assert(mailto.startsWith('mailto:atrezzostudiosv@gmail.com?subject=')&&decodeURIComponent(mailto).includes('qa@example.com')&&decodeURIComponent(mailto).includes('Sample test only & no actual message.'),'Incorrect mailto');
   count++;console.log('PASS editorial',width,lang);
  }catch(e){failures.push([width,lang,'editorial',String(e)]);console.error('FAIL editorial',width,lang,e.message)}finally{await ctx.close()}
 }
}finally{await browser.close()}
console.log(JSON.stringify({passed:count,failures})); if(failures.length)process.exitCode=1;
