import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const base='https://atrezzostudiosv-spec.github.io/ATREZZO-STUDIOS-AI/public/preview/v08/'
const output=process.env.QA_OUTPUT||'evidence'
await mkdir(output,{recursive:true})
const name=process.env.QA_BROWSER||'chromium',width=Number(process.env.QA_WIDTH||1440),lang=process.env.QA_LANG||'en'
const engine=name==='webkit'?webkit:chromium
const url=base+lang+'/launch.html?qa='+(process.env.GITHUB_SHA||'local')
let live=false
for(let attempt=0;attempt<36;attempt++){try{const r=await fetch(url+'&attempt='+attempt,{cache:'no-store',signal:AbortSignal.timeout(10000)});if(r.ok&&(await r.text()).includes('launch-h02.css?v=1')){live=true;break}}catch{}await new Promise(r=>setTimeout(r,5000))}
assert(live,'Launch preview not deployed')
const browser=await engine.launch(name==='chromium'?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}: {})
try{
for(const mode of ['normal','reduced','nojs']){
 const context=await browser.newContext({viewport:{width,height:width===375?812:900},reducedMotion:mode==='reduced'?'reduce':'no-preference',javaScriptEnabled:mode!=='nojs'})
 const page=await context.newPage(),errors=[],requests=new Set()
 page.on('pageerror',e=>errors.push(String(e)));page.on('request',req=>requests.add(req.url()))
 const response=await page.goto(url,{waitUntil:'load',timeout:60000})
 assert.equal(response.status(),200)
 if(mode==='normal'){await page.waitForFunction(()=>document.querySelector('#atrezzo-symbol-canvas-wrap canvas')||!document.documentElement.classList.contains('motion-active'),{},{timeout:20000});}
 const result=await page.evaluate(()=>{const ids=['hero-section','keyfacts-section','websites','express','custom','method','creative','studio','contact','footer'];return {ids:ids.map(id=>[id,Boolean(document.getElementById(id))]),legacy:!!document.querySelector('#atrezzo-services,#atz-service-mount,iframe'),mail:document.querySelector('#contact a[href="mailto:atrezzostudiosv@gmail.com"]')?.getAttribute('href'),lang:document.documentElement.lang,links:[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href')).filter(x=>x.length>1&&!document.getElementById(x.slice(1))),overflow:document.documentElement.scrollWidth>innerWidth+2}})
 assert(result.ids.every(x=>x[1]),JSON.stringify(result));assert(!result.legacy);assert.equal(result.mail,'mailto:atrezzostudiosv@gmail.com');assert.equal(result.lang,lang);assert(!result.overflow,'Horizontal overflow');assert.deepEqual(result.links,[],'Broken internal anchors')
 assert(![...requests].some(x=>/service-frame-engine|service-particles|h03-depth-sequence/.test(x)),'Retired engine requested')
 for(const id of ['express','custom','method','creative','studio','contact']){
  const item=page.locator('#'+id);await item.scrollIntoViewIfNeeded({timeout:15000});assert(await item.isVisible());const box=await item.boundingBox();assert(box&&box.width>0&&box.height>0,id);await page.screenshot({path:output+'/'+mode+'-'+id+'.png'})
 }
 // H02 native gallery: equal prominence, actual original media, accessible reading.
 const gallery=page.locator('#keyfacts-section .h02-gallery');
 assert.equal(await gallery.locator('article').count(),3);
 assert.equal(await page.locator('#work-section,#atz-work-mount,#atz-work-fallback').count(),0,'Retired horizontal scene present');
 await gallery.scrollIntoViewIfNeeded();
 const project=await gallery.evaluate(g=>({pin:!!g.closest('.pin-spacer'),overflow:g.scrollWidth>g.clientWidth+2,cards:[...g.children].map(c=>{const r=c.getBoundingClientRect(),im=c.querySelector('img');return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,title:c.querySelector('h3').textContent,link:c.querySelector('.h02-project-link').href,image:im.getAttribute('src'),media:im.complete&&im.naturalWidth>0,transform:getComputedStyle(c).transform}})}));
 assert(!project.pin&&!project.overflow&&project.cards.every(c=>c.transform==='none'&&c.right<=width+2&&c.x>=-2),JSON.stringify(project));
 assert(project.cards.every(c=>Math.abs(c.w-project.cards[0].w)<2),JSON.stringify(project));
 assert.deepEqual(project.cards.map(c=>c.title),['The Legacy Group','Print Dept. USA','Premium Energy Solutions']);
 assert.deepEqual(project.cards.map(c=>c.link),['https://www.dfwlegacygroup.com/','https://printdeptusa.com/','https://www.premiumenergysolutionsinc.com/']);
 if(width>=1024){assert(project.cards.every(c=>Math.abs(c.y-project.cards[0].y)<2&&Math.abs(c.h-project.cards[0].h)<2),JSON.stringify(project));assert(project.cards[0].right<project.cards[1].x&&project.cards[1].right<project.cards[2].x)}else{assert(project.cards[1].y>=project.cards[0].y+project.cards[0].h-2&&project.cards[2].y>=project.cards[1].y+project.cards[1].h-2,JSON.stringify(project))}
 for(const card of await gallery.locator('article').all()){
  await card.scrollIntoViewIfNeeded();
  await card.locator('img').evaluate(async im=>{await im.decode()});
  assert(await card.locator('.h02-project-link').isVisible());
  assert(await card.locator('h3').evaluate(n=>n.scrollWidth<=n.clientWidth+2));
  assert(await card.locator('p').evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 }
 if(mode==='normal'){
  const media=gallery.locator('[data-am-parallax]').first();
  const move=async(fraction)=>{
   await media.evaluate((n,f)=>window.scrollTo({top:n.getBoundingClientRect().top+scrollY-innerHeight*f,behavior:'instant'}),fraction);
   await page.waitForFunction(f=>{const n=document.querySelector('#keyfacts-section [data-am-parallax]'),c=n.firstElementChild,r=n.getBoundingClientRect(),t=Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight+r.height))),range=innerWidth>=1101?80:20;return n.hasAttribute('data-am-ready')&&Math.abs(r.top-innerHeight*f)<18&&Math.abs(parseFloat(c.style.getPropertyValue('--am-y'))-(-range+2*range*t))<2},fraction,{timeout:15000});
   return media.evaluate(n=>({y:parseFloat(n.firstElementChild.style.getPropertyValue('--am-y')),x:n.getBoundingClientRect().left}));
  };
  const entry=await move(.72),middle=await move(.24),reverse=await move(.72);
  assert(middle.y>entry.y&&Math.abs(reverse.y-entry.y)<3&&Math.abs(entry.x-middle.x)<2,JSON.stringify({entry,middle,reverse}));
 }else{assert(await gallery.locator('.h02-image-plane').evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).transform==='none'||getComputedStyle(n).transform==='matrix(1, 0, 0, 1, 0, 0)')))}
 await page.locator('#h02-heading').scrollIntoViewIfNeeded();
 if(mode==='normal')await page.waitForFunction(()=>[...document.querySelectorAll('#h02-heading .ty-unit')].every(n=>Number(getComputedStyle(n).opacity)>.95),{},{timeout:10000});
 await page.screenshot({path:output+'/'+mode+'-h02-gallery.png'});
 console.log(JSON.stringify({name,width,lang,mode,h02Gallery:project}));
 // H02/H03: match the approved H02 exit color; fade H03's complete atmosphere at entry.
 const entry=await page.evaluate(()=>{const w=document.querySelector('#keyfacts-section'),s=document.querySelector('#websites'),a=s.querySelector('.h03-atmosphere'),f=getComputedStyle(s,'::before');return {fade:f.backgroundImage,height:parseFloat(f.height),layer:Number(f.zIndex),atmosphere:Number(getComputedStyle(a).zIndex),previous:getComputedStyle(w).backgroundColor,gap:Math.abs(w.getBoundingClientRect().bottom-s.getBoundingClientRect().top)}});
 assert(entry.previous==='rgb(9, 8, 18)'&&entry.fade.includes('rgb(9, 8, 18) 0%')&&entry.height>=160&&entry.layer>entry.atmosphere&&entry.gap<2,JSON.stringify(entry));
 await page.evaluate(()=>{const s=document.querySelector('#websites');window.scrollTo({top:s.getBoundingClientRect().top+scrollY-innerHeight*.52,behavior:'instant'})});
 await page.screenshot({path:output+'/'+mode+'-h02-h03-seam.png'});
 // H03: seamless boundary to H04; suppress section focus ring only, not control focus.
 const seam=await page.evaluate(()=>{const s=document.querySelector('#websites'),a=s.querySelector('.h03-atmosphere'),m=document.querySelector('#method');s.focus({preventScroll:true});const cs=getComputedStyle(s),fade=getComputedStyle(s,'::after');return {outline:cs.outlineStyle,fade:fade.backgroundImage,height:parseFloat(fade.height),layer:Number(fade.zIndex),atmosphere:Number(getComputedStyle(a).zIndex),next:getComputedStyle(m).backgroundImage,gap:Math.abs(s.getBoundingClientRect().bottom-m.getBoundingClientRect().top)}});
 assert.equal(seam.outline,'none');assert(seam.fade.includes('rgb(0, 0, 0) 100%')&&seam.height>=210&&seam.layer>seam.atmosphere&&seam.next.includes('rgb(0, 0, 0) 0%')&&seam.gap<2,JSON.stringify(seam));
 // Capture the actual boundary rather than a screenshot of the cards alone.
 await page.evaluate(()=>{const m=document.querySelector('#method');window.scrollTo({top:m.getBoundingClientRect().top+scrollY-innerHeight*.52,behavior:'instant'})});
 await page.screenshot({path:output+'/'+mode+'-h03-h04-seam.png'});
 await page.keyboard.press('Tab');
 await page.locator('#websites .mi-cta').first().focus();
 assert(await page.locator('#websites .mi-cta').first().evaluate(n=>getComputedStyle(n).outlineStyle!=='none'),'CTA keyboard focus lost');
 // H03: approved compact two-card composition, with native details and real preview anchors.
 const cards=await page.evaluate(()=>{const e=document.getElementById('express'),c=document.getElementById('custom'),g=document.getElementById('atz-offers');const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right}};return {e:rect(e),c:rect(c),g:rect(g),overflow:[e,c].some(n=>n.scrollWidth>n.clientWidth+3),canvas:!!document.querySelector('#websites canvas'),ctas:[...g.querySelectorAll('.mi-cta')].map(a=>a.getAttribute('href'))}});
 assert(!cards.canvas&&!cards.overflow,JSON.stringify(cards));assert.deepEqual(cards.ctas,['#contact','#contact']);assert.equal(await page.locator('#websites .h03-intro nav').count(),0);assert.equal(await page.locator('#express .h03-art--express').count(),1);assert.equal(await page.locator('#custom .h03-art--custom').count(),1);assert.equal(await page.locator('#express').evaluate(n=>getComputedStyle(n,'::before').content),'none');
 if(width>=768){assert(Math.abs(cards.e.y-cards.c.y)<3,'Cards not aligned');assert(cards.e.right<cards.c.x);assert(cards.g.w<width-30,'Cards fill viewport')}else{assert(cards.c.y>cards.e.y+cards.e.h-2,'Mobile cards not stacked')}
 await page.locator('#express').scrollIntoViewIfNeeded();
 await page.locator('#express details summary').click();assert(await page.locator('#express details').evaluate(n=>n.open),'Details not functional');await page.locator('#express details summary').click();
 await page.screenshot({path:output+'/'+mode+'-h03-comparison.png'});
 // H03: fixed USD for every visitor, no selector, no currency conversion.
 const price=page.locator('[data-express-price]');
 assert.equal(await price.textContent(),lang==='en'?'From $399':'Desde 399 USD');
 assert.equal(await page.locator('#websites [data-market-select]').count(),0);
 assert(!(await page.locator('#websites').innerText()).includes('€'),'Unexpected EUR price');
 assert((await page.locator('#express .atz-price-note').textContent()).includes(lang==='en'?'one language':'un idioma'));
 assert((await page.locator('#express .atz-service-lead').textContent()).includes(lang==='en'?'eligible projects':'proyectos elegibles'));
 if(mode==='normal'){
  // Target untransformed grid position, and wait for actual scene state rather than a fixed 300ms.
  const move=async(fraction,min,max)=>{
   await page.evaluate(f=>{const el=document.querySelector('#express'),grid=document.querySelector('#atz-offers');const top=grid.getBoundingClientRect().top+scrollY+el.offsetTop;window.scrollTo({top:top-innerHeight*f,behavior:'instant'})},fraction);
   await page.waitForFunction(([lo,hi])=>{const n=Number(document.querySelector('#express').dataset.h03Progress);return n>=lo&&n<=hi},[min,max],{timeout:15000});
   return page.locator('#express').evaluate(n=>({progress:Number(n.dataset.h03Progress),transform:getComputedStyle(n).transform,art:getComputedStyle(n.querySelector('.h03-pane--back')).transform}))
  };
  const first=await move(.84,0,.4),aligned=await move(.13,.85,1),reverse=await move(.84,0,.4);
  assert(first.progress<aligned.progress&&reverse.progress<aligned.progress,JSON.stringify({first,aligned,reverse}));
  assert(first.art!==aligned.art,'Glass layers do not respond to scroll');
  console.log(JSON.stringify({name,width,lang,h03Motion:{first,aligned,reverse}}));
 }else{assert.equal(await page.locator('#express').evaluate(n=>getComputedStyle(n).transform),mode==='reduced'?'none':'matrix(1, 0, 0, 1, 0, 0)')}
 // Verify the approved typographic hierarchy in both languages and fallback modes.
 await page.evaluate(()=>document.fonts.ready)
 const typography=await page.evaluate(()=>{
  const selectors=['#atz-services-heading','#express h3','#custom h3','#h04-heading','#h05-title','#h06-title','#h07-title']
  return {headings:selectors.map(selector=>{const el=document.querySelector(selector);const cs=getComputedStyle(el);return {selector,weight:cs.fontWeight,family:cs.fontFamily,tracking:cs.letterSpacing,width:el.clientWidth,scrollWidth:el.scrollWidth,text:el.textContent.trim()}}),secondary:getComputedStyle(document.querySelector('#method [data-am-journey-step] h3')).fontWeight,accent:[...document.querySelectorAll('#atz-services-heading .atz-luminous,#atz-services-heading .am-word:last-child .am-char,#h04-heading .atz-luminous,#h05-title .atz-luminous,#h06-title .atz-luminous,#h06-title .am-word:nth-of-type(n+4) .am-char,#h07-title .h07-accent')].map(e=>({gradient:getComputedStyle(e).backgroundImage,shadow:getComputedStyle(e).textShadow})),font:document.fonts.check('700 48px Inter')}
 })
 assert(typography.font,'Inter 700 is unavailable')
 assert(typography.headings.every(h=>h.weight==='700'&&h.family.startsWith('Inter')),JSON.stringify(typography.headings))
 assert.equal(typography.secondary,'500','Secondary hierarchy changed')
 assert(typography.headings.every(h=>h.scrollWidth<=h.width+3),'Heading overflow '+JSON.stringify(typography.headings))
 assert(typography.accent.length>=5&&typography.accent.every(a=>a.gradient.includes('rgb(99, 143, 255)')&&a.gradient.includes('rgb(170, 121, 255)')&&a.shadow!=='none'),'Luminous accent missing')
 console.log(JSON.stringify({name,width,lang,mode,typography}))
 assert(await page.locator('#contact a[href^="mailto:"]').isVisible(),'Contact unavailable')
 assert.deepEqual(errors,[],'Uncaught browser errors');console.log(JSON.stringify({name,width,lang,mode,sections:result.ids.length,legacy:false,contact:result.mail}))
 await context.close()
}
}finally{await browser.close()}
