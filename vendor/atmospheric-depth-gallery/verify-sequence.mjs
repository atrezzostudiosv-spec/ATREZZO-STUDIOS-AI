import { chromium, webkit } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const dir='public/preview/v08/h03-depth-sequence'
const root='https://atrezzostudiosv-spec.github.io/ATREZZO-STUDIOS-AI/'+dir+'/'
const rev=process.env.GITHUB_SHA || 'colour-v1'
const stamp='?qa='+rev
const out=process.env.QA_OUTPUT || 'depth-live-evidence'
await mkdir(out,{recursive:true})
const assetNames=["business-first","visual-direction","purposeful-interaction","next-action","responsive-design","defined-scope"]
const labels={"es":[["El negocio primero.","La estructura responde a la oferta, al público y a la acción que necesita realizar el visitante."],["Una dirección visual propia.","Adaptamos el diseño a la identidad y al contenido del proyecto, no aplicamos una misma plantilla a todos."],["Interacción con sentido.","El movimiento apoya la narrativa y no sustituye información importante ni una navegación clara."],["Un camino claro hacia la siguiente acción.","Tu web debe explicar lo que haces, reflejar la calidad de tu trabajo y ayudar a las personas adecuadas a dar el siguiente paso."],["Un diseño revisado en distintos dispositivos.","Consideramos el comportamiento responsive, legibilidad, accesibilidad y funcionamiento antes del lanzamiento."],["Un alcance definido para tu proyecto.","La propuesta define páginas, entregables, integraciones, rondas de revisión, lanzamiento y precio antes de comenzar."]],"en":[["Business first.","The structure follows the offer, audience and action the visitor needs to take."],["A distinct visual direction.","Design is adapted to the identity and content of the project, not applied as an identical template."],["Purposeful interaction.","Motion supports the narrative and does not replace important information or clear navigation."],["A clear path to the next action.","Your website should explain what you do, reflect the quality of your work and help the right people take the next step."],["A design reviewed across devices.","We consider responsive behavior, legibility, accessibility and functionality before launch."],["A scope defined for your project.","The proposal defines pages, deliverables, integrations, review rounds, launch and price before work begins."]]}
const paths=['caption-v5.html','caption-v5-en.html','index.html','en.html','src/main.js','src/Experience/Engine.js','src/Experience/Gallery.js','src/Experience/index.js','src/data/galleryData.js','src/Experience/TrailController.js','src/Experience/Background/index.js','src/Experience/Background/AmbientStars.js','src/Experience/Label.js','src/css/base.css','src/css/canvas-v5.css','src/Experience/CaptionOverlap.js','loader/css.js','loader/vertex.js','loader/fragment.js',...assetNames.map(n=>'assets/'+n+'.svg')]
const sha=b=>createHash('sha256').update(b).digest('hex')
const problems=[]
// Avoid testing an old Pages artifact while its new directory is being deployed.
let deployed=false
for(let attempt=0;attempt<30;attempt++){
 try{const response=await fetch(root+'caption-v5.html?qa='+rev+'-'+attempt,{cache:'no-store',signal:AbortSignal.timeout(10000)});if(response.ok&&(await response.text()).includes('h03-sequence-caption-v5-r1')){deployed=true;break}}catch{}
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
   const page=await browser.newPage({viewport:{width,height:width===375?812:900}})
   const errors=[],textures=new Set(),messages=[],requests=new Set()
   page.on('request',r=>requests.add(r.url()))
   page.on('pageerror',e=>{errors.push(String(e));console.log(name,width,'PAGEERROR',String(e))})
   page.on('console',m=>{if(['warning','error'].includes(m.type())){messages.push(m.type()+': '+m.text());console.log(name,width,m.type(),m.text())}})
   page.on('requestfailed',r=>{console.log(name,width,'REQUESTFAIL',r.url(),r.failure()?.errorText);if(['script','image'].includes(r.resourceType())&&!/favicon/.test(r.url()))errors.push(r.url()+' '+r.failure()?.errorText)})
   page.on('response',r=>{if(r.status()>=400)console.log(name,width,'HTTP',r.status(),r.url());if(assetNames.some(n=>r.url().includes('/assets/'+n+'.svg'))&&r.ok())textures.add(r.url())})
   try{
    const response=await page.goto(root+'caption-v5.html'+stamp,{waitUntil:'load',timeout:45000})
    assert.equal(response.status(),200)
    await page.waitForFunction(()=>!document.body.classList.contains('loading')&&document.querySelector('.webgl')?.width>0&&document.querySelector('.velocity-visualizer'),{},{timeout:20000})
    await page.waitForTimeout(1000)
    assert.equal(await page.locator('meta[name="atrezzo-study"]').getAttribute('content'),'h03-sequence-caption-v5-r1')
    assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).color),'rgb(245, 245, 250)')
    assert([...requests].some(url=>url.includes('/src/Experience/Label.js?v=caption-v5-r1')),'Versioned Label module not loaded')
    assert([...requests].some(url=>url.includes('/src/css/canvas-v5.css?v=caption-v5-r1')),'Versioned CSS not loaded')
    assert(![...requests].some(url=>url.includes('/components/typography/ATZ-MOT-008.js')||url.includes('/components/typography/atrezzo-typography.css')),'Rejected reveal still requested')
    const readStars=()=>page.evaluate(async()=>{
      const {world}=await import('@/Experience/index.js')
      const b=world.background, points=b.ambientStars.points, u=points.material.uniforms
      return {parent:points.parent===b.scene,count:points.geometry.drawRange.count,time:u.uTime.value,depth:u.uDepth.value,canvas:document.querySelectorAll('canvas.webgl').length,transparent:points.material.transparent,depthWrite:points.material.depthWrite}
    })
    const readPlanes=()=>page.evaluate(async()=>{const {world}=await import('@/Experience/index.js');return world.gallery.planes.map(p=>({src:p.userData.texture?.image?.src,width:p.userData.texture?.image?.width,height:p.userData.texture?.image?.height,z:p.position.z}))})
    const planes=await readPlanes()
    assert.equal(planes.length,6)
    for(let i=0;i<6;i++){assert(planes[i].src?.includes(assetNames[i]+'.svg'));assert.equal(planes[i].width,960);assert.equal(planes[i].height,1200);assert.equal(planes[i].z,-i*5)}
    const checkLabel=async(index,lang='es')=>{
      await page.waitForFunction(i=>document.querySelector('.plane-label-overlay__index')?.textContent===String(i+1).padStart(2,'0'),index,{timeout:15000})
      assert.equal(await page.locator('.plane-label-card__word').textContent(),labels[lang][index][0])
      assert.equal(await page.locator('.plane-label-card__description').textContent(),labels[lang][index][1])
      assert(await page.locator('.plane-label-card__description').isVisible())
      assert(!(await page.locator('.plane-label-card__specs').isVisible()))
      const typography=await page.evaluate(async()=>{
        await document.fonts.load('500 21px Inter')
        await document.fonts.load('400 13px Inter')
        const title=getComputedStyle(document.querySelector('.plane-label-card__word'))
        const body=getComputedStyle(document.querySelector('.plane-label-card__description'))
        const index=getComputedStyle(document.querySelector('.plane-label-overlay__index'))
        return {heading:title.fontFamily,weight:title.fontWeight,tracking:title.letterSpacing,size:parseFloat(title.fontSize),body:body.fontFamily,bodyWeight:body.fontWeight,index:index.fontFamily,loaded:[...document.fonts].some(f=>f.family.replace(/"/g,'')==='Inter'&&f.status==='loaded')}
      })
      assert(typography.loaded && typography.heading.replace(/"/g,'').startsWith('Inter') && typography.body===typography.index,JSON.stringify(typography))
      assert.equal(typography.weight,'500')
      const docked=await page.evaluate(()=>matchMedia('(max-width:1100px), (max-aspect-ratio:3/2)').matches)
      const expectedSize=width<=767?23:docked?Math.min(36,Math.max(21,width*.02+2)):Math.min(52,Math.max(44,width*.034))
      assert(Math.abs(typography.size-expectedSize)<.1,'Title actual size '+typography.size+' expected '+expectedSize)
      assert.equal(typography.bodyWeight,'400')
      console.log(JSON.stringify({name,width,index,lang,titleSize:typography.size,expectedSize}))
      assert(typography.index.includes('monospace'))
      assert.equal(await page.locator('.plane-label-card__word .ty-unit').count(),0)
      assert.equal(await page.locator('[data-atz-id="ATZ-MOT-008"]').count(),0)
      const fade=await page.evaluate(()=>[...document.querySelectorAll('.plane-label-overlay__left,.plane-label-overlay__right')].map(el=>Number(getComputedStyle(el).opacity)))
      assert(fade.every(n=>n>=0.299 && n<=1),JSON.stringify(fade))
      const bounds=await page.evaluate(()=>{const canvas=document.querySelector('.webgl').getBoundingClientRect();const l=document.querySelector('.plane-label-overlay__left').getBoundingClientRect();const r=document.querySelector('.plane-label-overlay__right').getBoundingClientRect();return {titleWidth:l.width,descriptionWidth:r.width,columnsSeparated:l.right<=r.left,canvasBottom:canvas.bottom,top:Math.min(l.top,r.top),bottom:Math.max(l.bottom,r.bottom),right:Math.max(l.right,r.right),left:Math.min(l.left,r.left),w:innerWidth,h:innerHeight,docked:matchMedia('(max-width:1100px), (max-aspect-ratio:3/2)').matches}})
      assert(bounds.left>=-1 && bounds.right<=bounds.w+1 && bounds.bottom<=bounds.h+1)
      if(bounds.docked)assert(bounds.top>=bounds.canvasBottom-1,'Caption overlaps canvas in compact layout')
      else {assert(Math.abs(bounds.titleWidth-Math.min(width*.23,420))<1,'Left caption actual width '+bounds.titleWidth);assert(bounds.columnsSeparated,'Caption columns intersect');assert(Math.abs(bounds.descriptionWidth-Math.min(width*.1755,311))<1,'Right caption actual width '+bounds.descriptionWidth);assert(bounds.left>=bounds.w*.039 && bounds.right<=bounds.w*.961,'Desktop caption margins');assert(fade.every(n=>n>=0.299),'Readable opacity floor')}
      if(bounds.docked)assert(fade.every(n=>n===1),'Compact captions must not fade')
    }
    await checkLabel(0)
    const projection=await page.evaluate(async()=>{
      const {world}=await import('@/Experience/index.js')
      const {captionTarget,projectedImageBounds}=await import('./src/Experience/CaptionOverlap.js')
      const camera=world.label.camera, plane=world.gallery.planes[0]
      camera.updateMatrixWorld()
      const box=projectedImageBounds(plane,camera,document.querySelector('.webgl').getBoundingClientRect())
      if(!box)return null
      const inside={left:box.left,right:box.right,top:box.top,bottom:box.bottom}
      const outside={left:box.right+20,right:box.right+80,top:box.top,bottom:box.bottom}
      return {inside:captionTarget(inside,[{...box,opacity:1}]),outside:captionTarget(outside,[{...box,opacity:1}]),transparent:captionTarget(inside,[{...box,opacity:0}])}
    })
    assert(projection && projection.inside<0.31 && projection.outside===1 && projection.transparent===1,JSON.stringify(projection))
    const minFade=[1,1]
    const sampleFade=async()=>{const values=await page.evaluate(()=>[...document.querySelectorAll('.plane-label-overlay__left,.plane-label-overlay__right')].map(el=>Number(getComputedStyle(el).opacity)));values.forEach((n,i)=>minFade[i]=Math.min(minFade[i],n))}
    const start=await readStars()
    assert(start.parent && start.count>=72 && start.count<=320 && start.canvas===1 && start.transparent && !start.depthWrite)
    await page.waitForTimeout(300)
    assert((await readStars()).time>start.time)
    await page.screenshot({path:out+'/'+name+'-'+width+'-start.png'})
    await page.mouse.move(width/2,450)
    for(let i=1;i<6;i++){
      await page.mouse.wheel(0,500)
      await checkLabel(i)
      await sampleFade()
      await page.waitForTimeout(650)
      await sampleFade()
      await page.screenshot({path:out+'/'+name+'-'+width+'-piece-'+(i+1)+'.png'})
    }
    await page.waitForFunction(async(initial)=>{const {world}=await import('@/Experience/index.js');return world.background.ambientStars.points.material.uniforms.uDepth.value>initial+0.001},start.depth,{timeout:15000})
    for(let i=4;i>=0;i--){await page.mouse.wheel(0,-500);await checkLabel(i)}
    console.log(JSON.stringify({name,width,allSixLabels:true,reverse:true,allSixTextures:true,minCaptionOpacity:minFade}))
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.waitForFunction(()=>[...document.querySelectorAll('.plane-label-overlay__left,.plane-label-overlay__right')].every(el=>Number(getComputedStyle(el).opacity)===1),{},{timeout:5000})
    assert.equal(await page.locator('.plane-label-card__word').textContent(),labels.es[0][0])
    await page.waitForTimeout(250)
    const reduced=await readStars()
    assert.equal(reduced.time,0)
    assert.equal(reduced.depth,0)
    await page.waitForTimeout(200)
    assert.equal((await readStars()).time,0)
    console.log(JSON.stringify({name,width,stars:start.count,ambientMotion:true,parallax:true,reducedMotion:true}))
    assert.equal(textures.size,6)
    assert.deepEqual(errors,[])
    if(width===1440){await page.emulateMedia({reducedMotion:'no-preference'});await page.goto(root+'caption-v5-en.html'+stamp,{waitUntil:'load',timeout:45000});await checkLabel(0,'en');for(let i=1;i<6;i++){await page.mouse.wheel(0,500);await checkLabel(i,'en')} console.log(name,'English labels verified')}
    console.log(JSON.stringify({name,width,visible:true,textures:textures.size,scroll:true}))
   }catch(e){problems.push(name+' '+width+': '+e.message);console.log('FAIL',name,width,e.message,JSON.stringify({errors,messages}));try{await page.screenshot({path:out+'/'+name+'-'+width+'-failure.png'})}catch{}}
   finally{await page.close()}
  }
 }catch(e){problems.push(name+': '+e.message)}finally{await browser?.close()}
}
console.log('LIVE RESULT',JSON.stringify(problems))
assert.deepEqual(problems,[])
