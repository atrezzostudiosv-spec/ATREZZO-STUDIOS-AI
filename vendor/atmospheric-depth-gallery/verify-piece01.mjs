import { chromium, webkit } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const dir='public/preview/v08/h03-depth-piece01'
const root='https://atrezzostudiosv-spec.github.io/ATREZZO-STUDIOS-AI/'+dir+'/'
const rev=process.env.GITHUB_SHA || 'colour-v1'
const stamp='?qa='+rev
const out=process.env.QA_OUTPUT || 'depth-live-evidence'
await mkdir(out,{recursive:true})
const paths=['index.html','src/main.js','src/Experience/Engine.js','src/Experience/Gallery.js','src/Experience/index.js','src/data/galleryData.js','src/Experience/TrailController.js','src/Experience/Background/index.js','src/Experience/Background/AmbientStars.js','src/Experience/Label.js','assets/business-first.svg','src/css/base.css','src/css/canvas.css','loader/css.js','loader/vertex.js','loader/fragment.js',...Array.from({length:5},(_,i)=>'loader/flower-0'+(i+1)+'.js')]
const sha=b=>createHash('sha256').update(b).digest('hex')
const problems=[]
// Avoid testing an old Pages artifact while its new directory is being deployed.
let deployed=false
for(let attempt=0;attempt<30;attempt++){
 try{const response=await fetch(root+'index.html?qa='+rev+'-'+attempt,{cache:'no-store',signal:AbortSignal.timeout(10000)});if(response.ok&&(await response.text()).includes('h03-piece01-v1')){deployed=true;break}}catch{}
 await new Promise(resolve=>setTimeout(resolve,5000))
}
assert(deployed,'Colour-study revision not deployed')

for(const path of paths){
 try{
  const response=await fetch(root+path+stamp,{cache:'no-store',signal:AbortSignal.timeout(20000)})
  const body=Buffer.from(await response.arrayBuffer())
  const expected=await readFile(process.env.GITHUB_WORKSPACE+'/'+dir+'/'+path)
  const type=response.headers.get('content-type')
  const same=sha(body)===sha(expected)
  console.log(JSON.stringify({path,url:response.url,status:response.status,type,same,bytes:body.length,cache:response.headers.get('age')}))
  if(!response.ok||!same||(/\.js$/.test(path)&&!/javascript/.test(type||'')))problems.push('HTTP/source mismatch '+path)
 }catch(e){problems.push(path+': '+e.message)}
}
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 let browser
 try{
  browser=await engine.launch(name==='chromium'?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}: {})
  for(const width of [1440,1024,768,375]){
   const page=await browser.newPage({viewport:{width,height:900}})
   const errors=[],textures=new Set(),messages=[]
   page.on('pageerror',e=>{errors.push(String(e));console.log(name,width,'PAGEERROR',String(e))})
   page.on('console',m=>{if(['warning','error'].includes(m.type())){messages.push(m.type()+': '+m.text());console.log(name,width,m.type(),m.text())}})
   page.on('requestfailed',r=>{console.log(name,width,'REQUESTFAIL',r.url(),r.failure()?.errorText);if(['script','image'].includes(r.resourceType())&&!/favicon/.test(r.url()))errors.push(r.url()+' '+r.failure()?.errorText)})
   page.on('response',r=>{if(r.status()>=400)console.log(name,width,'HTTP',r.status(),r.url());if((/\/src\/assets\/flower-0[2-5]\.webp(?:\?|$)/.test(r.url())||/\/assets\/business-first\.svg(?:\?|$)/.test(r.url()))&&r.ok())textures.add(r.url())})
   try{
    const response=await page.goto(root+stamp,{waitUntil:'load',timeout:45000})
    assert.equal(response.status(),200)
    await page.waitForFunction(()=>!document.body.classList.contains('loading')&&document.querySelector('.webgl')?.width>0&&document.querySelector('.velocity-visualizer'),{},{timeout:20000})
    await page.waitForTimeout(1000)
    assert.equal(await page.locator('meta[name="atrezzo-study"]').getAttribute('content'),'h03-piece01-v1')
    assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).color),'rgb(245, 245, 250)')
    const readStars=()=>page.evaluate(async()=>{
      const {world}=await import('@/Experience/index.js')
      const b=world.background, points=b.ambientStars.points, u=points.material.uniforms
      return {parent:points.parent===b.scene,count:points.geometry.drawRange.count,time:u.uTime.value,depth:u.uDepth.value,canvas:document.querySelectorAll('canvas.webgl').length,transparent:points.material.transparent,depthWrite:points.material.depthWrite}
    })
    assert.equal(await page.locator('.plane-label-card__word').textContent(),"El negocio primero.")
    assert.equal(await page.locator('.plane-label-card__description').textContent(),"La estructura responde a la oferta, al público y a la acción que necesita realizar el visitante.")
    assert(await page.locator('.plane-label-card__description').isVisible())
    assert(!(await page.locator('.plane-label-card__specs').isVisible()))
    const firstTexture=await page.evaluate(async()=>{const {world}=await import('@/Experience/index.js');const p=world.gallery.planes[0];return {src:p.userData.texture?.image?.src,width:p.userData.texture?.image?.width,height:p.userData.texture?.image?.height}})
    assert(firstTexture.src.includes('business-first.svg') && firstTexture.width===960 && firstTexture.height===1200)
    const start=await readStars()
    assert(start.parent && start.count>=72 && start.count<=320 && start.canvas===1 && start.transparent && !start.depthWrite)
    await page.waitForTimeout(300)
    assert((await readStars()).time>start.time)
    await page.screenshot({path:out+'/'+name+'-'+width+'-start.png'})
    await page.keyboard.press('d')
    await page.mouse.move(width/2,450)
    await page.mouse.wheel(0,800)
    await page.waitForFunction(()=>Number(document.querySelector('.velocity-visualizer__value')?.textContent)>0.001,{},{timeout:5000})
    await page.waitForFunction(async(initial)=>{const {world}=await import('@/Experience/index.js');return world.background.ambientStars.points.material.uniforms.uDepth.value>initial+0.001},start.depth,{timeout:15000})
    await page.mouse.wheel(0,-800)
    await page.waitForFunction(()=>Number(document.querySelector('.velocity-visualizer__value')?.textContent)<-0.001,{},{timeout:5000})
    await page.mouse.wheel(0,800)
    await page.waitForTimeout(700)
    await page.keyboard.press('d')
    await page.screenshot({path:out+'/'+name+'-'+width+'-scrolled.png'})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.waitForTimeout(250)
    const reduced=await readStars()
    assert.equal(reduced.time,0)
    assert.equal(reduced.depth,0)
    await page.waitForTimeout(200)
    assert.equal((await readStars()).time,0)
    console.log(JSON.stringify({name,width,stars:start.count,ambientMotion:true,parallax:true,reducedMotion:true}))
    assert.equal(textures.size,5)
    assert.deepEqual(errors,[])
    console.log(JSON.stringify({name,width,visible:true,textures:textures.size,scroll:true}))
   }catch(e){problems.push(name+' '+width+': '+e.message);console.log('FAIL',name,width,e.message,JSON.stringify({errors,messages}));try{await page.screenshot({path:out+'/'+name+'-'+width+'-failure.png'})}catch{}}
   finally{await page.close()}
  }
 }catch(e){problems.push(name+': '+e.message)}finally{await browser?.close()}
}
console.log('LIVE RESULT',JSON.stringify(problems))
assert.deepEqual(problems,[])
