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
const paths=['en/h03-v6.html','es/h03-v6.html','host-h03-v6.js','h03-bridge-v6.css','h03-depth-sequence/embed-v6.html','h03-depth-sequence/embed-v6-en.html','h03-depth-sequence/src/embed-v6.js','h03-depth-sequence/src/css/canvas-v6.css','h03-depth-sequence/src/data/galleryData-v6.js',...['business-first','visual-direction','purposeful-interaction','next-action','responsive-design','defined-scope'].map(n=>'h03-depth-sequence/assets-v6/'+n+'.svg')]
let deployed=false
for(let attempt=0;attempt<48;attempt++){
 try{const response=await fetch(base+'en/h03-v6.html'+stamp+'-'+attempt,{cache:'no-store',signal:AbortSignal.timeout(10000)});if(response.ok&&(await response.text()).includes('host-h03-v6.js?v=2')){deployed=true;break}}catch{}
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
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 let browser
 try{
 browser=await engine.launch(name==='chromium'?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}: {})
 for(const [width,lang] of [[1440,'en'],[1024,'es'],[768,'en'],[375,'es']]){
 const height=width===375?812:900
 const page=await browser.newPage({viewport:{width,height}})
 const errors=[]
 page.on('pageerror',err=>errors.push(String(err)))
 try{
 const response=await page.goto(base+lang+'/h03-v6.html'+stamp,{waitUntil:'load',timeout:60000})
 assert.equal(response.status(),200)
 await page.waitForFunction(()=>document.querySelector('.atz-h03-v6')?.dataset.h03End&&document.querySelector('#work-section'),{},{timeout:30000})
 const scene=page.locator('.atz-h03-v6')
 const frame=page.frameLocator('.atz-h03-v6 iframe')
 const seek=async p=>{
   await page.evaluate(p=>{const el=document.querySelector('.atz-h03-v6');const a=Number(el.dataset.h03Start),b=Number(el.dataset.h03End);window.scrollTo(0,a+(b-a)*p)},p)
   await page.waitForFunction(p=>Math.abs(Number(document.querySelector('.atz-h03-v6').dataset.h03Progress)-p)<.055,p,{timeout:20000})
 }
 // First reach the existing pin (loads the iframe near the real portfolio handoff).
 await page.evaluate(()=>{const el=document.querySelector('.atz-h03-v6');window.scrollTo(0,Number(el.dataset.h03Start)+16)})
 await page.waitForFunction(()=>document.querySelector('.atz-h03-v6')?.dataset.h03Ready==='true',{},{timeout:45000})
 await seek(.015)
 const title=frame.locator('.plane-label-card__word')
 const number=frame.locator('.plane-label-overlay__index')
 await number.waitFor({state:'visible',timeout:20000})
 const sourceFrame=page.frames().find(f=>/embed-v6/.test(f.url()))
 assert(sourceFrame,'Missing depth document')
 const read=()=>sourceFrame.evaluate(async()=>{const {world}=await import('@/Experience/index.js');const h=document.querySelector('.plane-label-card__word');return {z:world.label.camera?.position.z,active:document.documentElement.dataset.h03Active,planes:world.gallery.planes.map(p=>({url:p.userData.texture?.image?.src,w:p.userData.texture?.image?.width,h:p.userData.texture?.image?.height})),size:parseFloat(getComputedStyle(h).fontSize),weight:getComputedStyle(h).fontWeight,overflow:document.documentElement.scrollWidth>innerWidth+1}})
 const states=[]
 for(const [i,p] of [0.015,.2,.4,.6,.8,.985].entries()){
   await seek(p)
   const expected=String(i+1).padStart(2,'0')
   await sourceFrame.waitForFunction(n=>document.querySelector('.plane-label-overlay__index')?.textContent===n,expected,{timeout:20000})
   const state=await read();assert.equal(state.active,'true');assert.equal(state.planes.length,6);assert(state.planes.every(x=>x.url?.includes('/assets-v6/')&&x.w===960&&x.h===1200));assert.equal(state.weight,'700');assert(!state.overflow)
   states.push(state.z)
   await page.screenshot({path:output+'/'+name+'-'+width+'-chapter-'+expected+'.png'})
 }
 assert(states.every((z,i)=>i===0||z<states[i-1]),'Camera depth not monotonic')
 await seek(.4)
 await sourceFrame.waitForFunction(()=>document.querySelector('.plane-label-overlay__index')?.textContent==='03',{},{timeout:20000})
 const before=await page.evaluate(()=>scrollY)
 await page.mouse.move(width/2,height/2);await page.mouse.wheel(0,600)
 await page.waitForFunction(y=>scrollY>y+100,before,{timeout:15000})
 await page.evaluate(()=>{const el=document.querySelector('#express');window.scrollTo(0,el.getBoundingClientRect().top+scrollY+8)})
 await page.waitForFunction(()=>Math.abs(document.querySelector('#express').getBoundingClientRect().top)<100,{},{timeout:15000})
 await sourceFrame.waitForFunction(()=>document.documentElement.dataset.h03Active==='false',{},{timeout:10000})
 await page.waitForFunction(()=>document.querySelector('#atz-v07-field')?.dataset.rendered==='true',{},{timeout:20000})
 const energy=await page.evaluate(()=>{const c=document.querySelector('#atz-v07-field');const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let total=0;for(let i=0;i<pixels.length;i+=4)total+=pixels[i]+pixels[i+1]+pixels[i+2]+pixels[i+3];return total})
 assert(energy>0,'Express original atmosphere empty')
 assert(await page.locator('#express h3').isVisible())
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
 await page.screenshot({path:output+'/'+name+'-'+width+'-express.png'})
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({name,width,lang,states,expressEnergy:energy,reverse:true,wheel:true,paused:true}))
 }catch(e){failures.push(name+' '+width+': '+e.message);console.log('FAIL',name,width,e.message,JSON.stringify(errors));try{await page.screenshot({path:output+'/'+name+'-'+width+'-failure.png'})}catch{}}
 finally{await page.close()}
 }
 const reduced=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'})
 await reduced.goto(base+'es/h03-v6.html'+stamp)
 assert(await reduced.locator('.atz-h03-v6-text').isVisible());assert.equal(await reduced.locator('.atz-h03-v6-text article').count(),6);assert(await reduced.locator('#express h3').isVisible())
 await reduced.close()
 const nojs=await browser.newPage({viewport:{width:1440,height:900},javaScriptEnabled:false})
 await nojs.goto(base+'en/h03-v6.html'+stamp);assert(await nojs.locator('.atz-h03-v6-text').isVisible());assert.equal(await nojs.locator('.atz-h03-v6-text article').count(),6);await nojs.close()
 }catch(e){failures.push(name+': '+e.message)}finally{await browser?.close()}
}
console.log('CANDIDATE RESULT',JSON.stringify(failures));assert.deepEqual(failures,[])
