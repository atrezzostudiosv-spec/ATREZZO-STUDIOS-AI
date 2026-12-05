import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir,readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const root='https://atrezzostudiosv-spec.github.io/ATREZZO-STUDIOS-AI/'
const base=root+'public/preview/v08/'
const output=process.env.QA_OUTPUT||'evidence'
const revision=process.env.GITHUB_SHA||'local'
const stamp='?qa='+revision
await mkdir(output,{recursive:true})
const hash=b=>createHash('sha256').update(b).digest('hex')
const paths=['en/h03-v8.html','es/h03-v8.html','host-h03-v8.js','h03-bridge-v8.css','h03-depth-sequence/embed-v8.html','h03-depth-sequence/embed-v8-en.html','h03-depth-sequence/src/embed-v8.js','h03-depth-sequence/src/css/canvas-v7.css','h03-depth-sequence/src/data/galleryData-v7.js','h03-depth-sequence/src/Experience/Label-v7.js','h03-depth-sequence/src/Experience/CaptionOverlap-v7.js',...['business-first','visual-direction','purposeful-interaction','next-action','responsive-design','defined-scope'].map(n=>'h03-depth-sequence/assets-v6/'+n+'.svg')]
let deployed=false
for(let attempt=0;attempt<48;attempt++){
 try{const response=await fetch(base+'en/h03-v8.html'+stamp+'-'+attempt,{cache:'no-store',signal:AbortSignal.timeout(10000)});if(response.ok&&(await response.text()).includes('host-h03-v8.js?v=2')){deployed=true;break}}catch{}
 await new Promise(resolve=>setTimeout(resolve,5000))
}
assert(deployed,'Candidate revision not deployed')
for(const path of paths){
 const response=await fetch(base+path+stamp,{cache:'no-store',signal:AbortSignal.timeout(20000)})
 assert(response.ok,path)
 const bytes=Buffer.from(await response.arrayBuffer())
 const expected=await readFile(process.env.GITHUB_WORKSPACE+'/public/preview/v08/'+path)
 assert.equal(hash(bytes),hash(expected),'Published source mismatch: '+path)
}
const failures=[]
const browserFilter=process.env.QA_BROWSER||''
const widthFilter=Number(process.env.QA_WIDTH||0)
assert(!browserFilter||['chromium','webkit'].includes(browserFilter),'Unknown browser filter')
assert(!widthFilter||[1440,1024,768,375].includes(widthFilter),'Unknown viewport filter')
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 if(browserFilter&&name!==browserFilter)continue
 let browser
 try{
 browser=await engine.launch(name==='chromium'?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}: {})
 for(const [width,lang] of [[1440,'en'],[1024,'es'],[768,'en'],[375,'es']]){
 if(widthFilter&&width!==widthFilter)continue
 const height=width===375?812:900
 const page=await browser.newPage({viewport:{width,height}})
 const errors=[],messages=[],requests=new Set();let phase='initial load'
 page.on('pageerror',err=>errors.push(String(err)))
 page.on('console',m=>{if(['warning','error'].includes(m.type()))messages.push(m.type()+': '+m.text())})
 page.on('request',req=>requests.add(req.url()))
 try{
 const response=await page.goto(base+lang+'/h03-v8.html'+stamp,{waitUntil:'load',timeout:60000})
 assert.equal(response.status(),200)
 await page.waitForFunction(()=>document.querySelector('.atz-h03-v8')?.dataset.h03End&&document.querySelector('#work-section'),{},{timeout:30000})
 assert.equal(await page.locator('#atrezzo-services').count(),0,'Retired text scene mounted')
 assert(![...requests].some(url=>url.includes('/service-frame-engine.js')),'Retired text engine requested')
 const scene=page.locator('.atz-h03-v8')
 const frame=page.frameLocator('body > .atz-h03-v8-layer iframe')
 const seek=async p=>{
   await page.evaluate(p=>{const el=document.querySelector('.atz-h03-v8');const a=Number(el.dataset.h03Start),b=Number(el.dataset.h03End);window.scrollTo(0,a+(b-a)*p)},p)
   await page.waitForFunction(p=>Math.abs(Number(document.querySelector('.atz-h03-v8').dataset.h03Progress)-p)<.055,p,{timeout:20000})
 }
 // First reach the existing pin (loads the iframe near the real portfolio handoff).
 phase='enter H03A'
 await page.evaluate(()=>{const el=document.querySelector('.atz-h03-v8');window.scrollTo(0,Number(el.dataset.h03Start)+16)})
 await page.waitForFunction(()=>{const stage=document.querySelector('.atz-h03-v8'),layer=document.querySelector('body > .atz-h03-v8-layer');return stage?.dataset.h03Frame==='ready'&&stage.hasAttribute('data-h03-ready')&&layer?.hasAttribute('data-visible')&&layer.querySelector('iframe')?.contentDocument?.documentElement?.dataset.h03Active==='true'},{},{timeout:45000})
 await seek(.015)
 const title=frame.locator('.plane-label-card__word')
 const number=frame.locator('.plane-label-overlay__index')
 await number.waitFor({state:'visible',timeout:20000})
 const sourceFrame=page.frames().find(f=>/embed-v8/.test(f.url()))
 assert(sourceFrame,'Missing depth document')
 assert.equal(await page.locator('body > .atz-h03-v8-layer iframe').count(),1,'Frame not in stable document layer')
 const firstFrameUrl=sourceFrame.url()
 const geometry=await page.evaluate(()=>{const track=document.querySelector('#atz-service-mount'),stage=track.querySelector('.atz-h03-v8'),offers=document.querySelector('#atz-offers'),r=track.getBoundingClientRect();return {height:r.height,stage:stage.offsetHeight,trackBottom:r.bottom+scrollY,offerTop:offers.getBoundingClientRect().top+scrollY,end:Number(stage.dataset.h03End),native:track.hasAttribute('data-h03-track'),sticky:getComputedStyle(stage).position}})
 assert(geometry.native&&geometry.sticky==='sticky','Native H03 track missing');assert(Math.abs(geometry.trackBottom-geometry.end-geometry.stage)<3,'Track/end mismatch '+JSON.stringify(geometry));assert(geometry.offerTop>=geometry.trackBottom-3,'Offers overlap reserved H03 track '+JSON.stringify(geometry));console.log(JSON.stringify({name,width,phase:'native geometry',...geometry}))
 const read=()=>sourceFrame.evaluate(async()=>{const {world}=await import('@/Experience/index.js');const h=document.querySelector('.plane-label-card__word');return {z:world.label.camera?.position.z,active:document.documentElement.dataset.h03Active,planes:world.gallery.planes.map(p=>({url:p.userData.texture?.image?.src,w:p.userData.texture?.image?.width,h:p.userData.texture?.image?.height})),size:parseFloat(getComputedStyle(h).fontSize),weight:getComputedStyle(h).fontWeight,overflow:document.documentElement.scrollWidth>innerWidth+1}})
 const frameIntervals=()=>page.evaluate(()=>new Promise(resolve=>{const samples=[];let previous=performance.now();const tick=now=>{samples.push(now-previous);previous=now;if(samples.length<45)requestAnimationFrame(tick);else{samples.shift();const sorted=samples.slice().sort((a,b)=>a-b);resolve({median:sorted[Math.floor(sorted.length/2)],p95:sorted[Math.floor(sorted.length*.95)],max:sorted.at(-1),samples:sorted.length})}};requestAnimationFrame(tick)}))
 const states=[]
 const noLetters=()=>page.evaluate(()=>!document.querySelector('#atrezzo-services')&&![...document.body.children].some(el=>el.style.position==='fixed'&&el.style.zIndex==='999'&&el.style.isolation==='isolate'&&el.querySelector('span')))
 for(const [i,p] of [0.015,.2,.4,.6,.8,.985].entries()){
   phase='chapter '+(i+1)
   await seek(p)
   const expected=String(i+1).padStart(2,'0')
   await sourceFrame.waitForFunction(n=>document.querySelector('.plane-label-overlay__index')?.textContent===n,expected,{timeout:20000})
   assert.equal(sourceFrame.url(),firstFrameUrl,'Frame navigated in native track');assert(!sourceFrame.isDetached(),'Frame detached in native track')
   const alignment=await scene.evaluate(el=>({top:el.getBoundingClientRect().top,end:Number(el.dataset.h03End),y:scrollY}));assert(Math.abs(alignment.top)<3,'Sticky stage not aligned '+JSON.stringify(alignment))
   assert.equal(await page.locator('#atz-service-mount .atz-galaxy').count(),0,'Offer renderer started inside H03A')
   const state=await read();assert.equal(state.active,'true');assert.equal(state.planes.length,6);assert(state.planes.every(x=>x.url?.includes('/assets-v6/')&&x.w===960&&x.h===1200));assert.equal(state.weight,'700');assert(!state.overflow)
   const opacity=await sourceFrame.evaluate(()=>[...document.querySelectorAll('.plane-label-overlay__left,.plane-label-overlay__right')].map(e=>Number(getComputedStyle(e).opacity)))
   assert(opacity.every(n=>n>=.679&&n<=1),'Caption fade too low '+JSON.stringify(opacity));assert(await noLetters(),'Retired letters visible')
   await sourceFrame.waitForFunction(i=>document.querySelector('.plane-label-overlay__index')?.textContent===String(i+1).padStart(2,'0'),i)
   states.push(state.z)
   if(i===2){const timing=await frameIntervals();console.log(JSON.stringify({name,width,phase:'H03 frame intervals ms',...timing}));assert(Number.isFinite(timing.p95)&&timing.samples>=40,'Frame timing unavailable')}
   console.log(JSON.stringify({name,width,phase,depth:state.z,opacity}))
   await page.screenshot({path:output+'/'+name+'-'+width+'-chapter-'+expected+'.png'})
 }
 assert(states.every((z,i)=>i===0||z<states[i-1]),'Camera depth not monotonic')
 phase='reverse to chapter 03'
 await seek(.4)
 await sourceFrame.waitForFunction(()=>document.querySelector('.plane-label-overlay__index')?.textContent==='03',{},{timeout:20000})
 phase='native wheel'
 const before=await page.evaluate(()=>({y:scrollY,p:Number(document.querySelector('.atz-h03-v8').dataset.h03Progress)}))
 await page.mouse.move(width/2,height/2);await page.mouse.wheel(0,600)
 await page.waitForFunction(b=>scrollY>b.y+50||Number(document.querySelector('.atz-h03-v8').dataset.h03Progress)>b.p+.015,before,{timeout:15000})
 assert(await noLetters(),'Retired letters after wheel')
 phase='wheel completion'
 await page.evaluate(()=>new Promise(resolve=>{let previous=scrollY,stable=0;const tick=()=>{const y=scrollY;stable=Math.abs(y-previous)<1?stable+1:0;previous=y;if(stable>=12)resolve();else requestAnimationFrame(tick)};requestAnimationFrame(tick)}))
 phase='exit to Express'
 await page.evaluate(()=>{const el=document.querySelector('#express');window.scrollTo({top:el.getBoundingClientRect().top+scrollY+8,behavior:'instant'})})
 await page.waitForFunction(()=>{const track=document.querySelector('#atz-service-mount'),el=document.querySelector('#express');return track.getBoundingClientRect().bottom<=1&&Math.abs(el.getBoundingClientRect().top)<100},{},{timeout:15000})
 phase='renderer pause'
 await page.waitForFunction(()=>{const stage=document.querySelector('.atz-h03-v8'),f=document.querySelector('body > .atz-h03-v8-layer iframe');return stage?.dataset.h03Frame==='released'||f?.contentDocument?.documentElement?.dataset.h03Active==='false'},{},{timeout:15000})
 phase='Express original particles'
 await page.waitForFunction(()=>{const track=document.querySelector('#atz-service-mount'),field=document.querySelector('#atz-v07-field');return track.getBoundingClientRect().bottom<=1&&field?.dataset.rendered==='true'&&Math.abs(document.querySelector('#express').getBoundingClientRect().top)<100},{},{timeout:20000})
 const energy=await page.evaluate(()=>{const c=document.querySelector('#atz-v07-field');const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let total=0;for(let i=0;i<pixels.length;i+=4)total+=pixels[i]+pixels[i+1]+pixels[i+2]+pixels[i+3];return total})
 assert(energy>0,'Express original atmosphere empty')
 assert(await page.locator('#express h3').isVisible());assert(await noLetters(),'Retired letters on Express')
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
 const offerTiming=await frameIntervals();console.log(JSON.stringify({name,width,phase:'Express frame intervals ms',...offerTiming}));assert(Number.isFinite(offerTiming.p95)&&offerTiming.samples>=40)
 await page.screenshot({path:output+'/'+name+'-'+width+'-express.png'})
 phase='release gallery below offers'
 await page.evaluate(()=>{const el=document.querySelector('#method');window.scrollTo(0,el.getBoundingClientRect().top+scrollY+8)})
 await page.waitForFunction(()=>{const stage=document.querySelector('.atz-h03-v8'),f=document.querySelector('body > .atz-h03-v8-layer iframe');return stage?.dataset.h03Frame==='released'&&f?.getAttribute('src')==='about:blank'},{},{timeout:15000})
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({name,width,lang,states,expressEnergy:energy,reverse:true,wheel:true,paused:true,released:true}))
 }catch(e){failures.push(name+' '+width+' '+phase+': '+e.message);let diagnostic=null;try{diagnostic=await page.evaluate(()=>{const el=document.querySelector('.atz-h03-v8'),f=document.querySelector('body > .atz-h03-v8-layer iframe');return {y:scrollY,rect:el?.getBoundingClientRect().toJSON(),dataset:el?{...el.dataset}:null,frame:f?.getAttribute('src'),child:f?.contentDocument?.documentElement?.dataset?{...f.contentDocument.documentElement.dataset}:null,chapter:f?.contentDocument?.querySelector('.plane-label-overlay__index')?.textContent,track:document.querySelector('#atz-service-mount')?.getBoundingClientRect().toJSON(),express:document.querySelector('#express')?.getBoundingClientRect().toJSON(),offers:document.querySelector('#atz-offers')?.getBoundingClientRect().toJSON(),field:document.querySelector('#atz-v07-field')?.dataset.rendered}})}catch{};console.log('FAIL',name,width,phase,e.message,JSON.stringify({errors,messages,diagnostic}));try{await page.screenshot({path:output+'/'+name+'-'+width+'-failure.png'})}catch{}}
 finally{await page.close()}
 }
 if(!widthFilter||widthFilter===375){
 const reduced=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'})
 await reduced.goto(base+'es/h03-v8.html'+stamp)
 assert(await reduced.locator('.atz-h03-v8-text').isVisible());assert.equal(await reduced.locator('.atz-h03-v8-text article').count(),6);assert(await reduced.locator('#express h3').isVisible())
 await reduced.close()
 const fallback=await browser.newPage({viewport:{width:1024,height:900}})
 await fallback.route('**/embed-v8-en.html*',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><script>parent.postMessage({type:"atz-h03-failed-v8",session:new URLSearchParams(location.search).get("session")},location.origin)</script>'}))
 await fallback.goto(base+'en/h03-v8.html'+stamp)
 await fallback.waitForFunction(()=>document.querySelector('.atz-h03-v8')?.dataset.h03End,{},{timeout:30000})
 await fallback.evaluate(()=>window.scrollTo(0,Number(document.querySelector('.atz-h03-v8').dataset.h03Start)+16))
 await fallback.waitForFunction(()=>document.querySelector('.atz-h03-v8')?.dataset.h03Fallback==='renderer',{},{timeout:30000})
 assert(await fallback.locator('.atz-h03-v8-text').isVisible());assert.equal(await fallback.locator('#atrezzo-services').count(),0);assert(await fallback.locator('#express h3').isVisible());await fallback.close()
 const nojs=await browser.newPage({viewport:{width:1440,height:900},javaScriptEnabled:false})
 await nojs.goto(base+'en/h03-v8.html'+stamp);assert(await nojs.locator('.atz-h03-v8-text').isVisible());assert.equal(await nojs.locator('.atz-h03-v8-text article').count(),6);await nojs.close()
 }
 }catch(e){failures.push(name+': '+e.message)}finally{await browser?.close()}
}
console.log('CANDIDATE RESULT',JSON.stringify(failures));assert.deepEqual(failures,[])
