import { chromium, webkit } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const dir='public/preview/v08/h03-depth-original'
const root='https://atrezzostudiosv-spec.github.io/ATREZZO-STUDIOS-AI/'+dir+'/'
const rev='3193743fee946e44cda87df481bb8e9f2b4a42fa'
const stamp='?qa='+rev
const out=process.env.QA_OUTPUT || 'depth-live-evidence'
await mkdir(out,{recursive:true})
const paths=['index.html','src/main.js','src/Experience/Engine.js','src/Experience/Gallery.js','src/Experience/index.js','src/Experience/Background/index.js','src/css/base.css','src/css/canvas.css','loader/css.js','loader/vertex.js','loader/fragment.js',...Array.from({length:5},(_,i)=>'loader/flower-0'+(i+1)+'.js')]
const sha=b=>createHash('sha256').update(b).digest('hex')
const problems=[]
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
  for(const width of [1440,375]){
   const page=await browser.newPage({viewport:{width,height:900}})
   const errors=[],textures=new Set(),messages=[]
   page.on('pageerror',e=>{errors.push(String(e));console.log(name,width,'PAGEERROR',String(e))})
   page.on('console',m=>{if(['warning','error'].includes(m.type())){messages.push(m.type()+': '+m.text());console.log(name,width,m.type(),m.text())}})
   page.on('requestfailed',r=>{console.log(name,width,'REQUESTFAIL',r.url(),r.failure()?.errorText);if(['script','image'].includes(r.resourceType())&&!/favicon/.test(r.url()))errors.push(r.url()+' '+r.failure()?.errorText)})
   page.on('response',r=>{if(r.status()>=400)console.log(name,width,'HTTP',r.status(),r.url());if(/\/src\/assets\/flower-0[1-5]\.webp(?:\?|$)/.test(r.url())&&r.ok())textures.add(r.url())})
   try{
    const response=await page.goto(root+stamp,{waitUntil:'load',timeout:45000})
    assert.equal(response.status(),200)
    await page.waitForFunction(()=>!document.body.classList.contains('loading')&&document.querySelector('.webgl')?.width>0&&document.querySelector('.velocity-visualizer'),{},{timeout:20000})
    await page.waitForTimeout(1000)
    await page.screenshot({path:out+'/'+name+'-'+width+'-start.png'})
    await page.keyboard.press('d')
    await page.mouse.move(width/2,450)
    await page.mouse.wheel(0,800)
    await page.waitForFunction(()=>Number(document.querySelector('.velocity-visualizer__value')?.textContent)>0.001,{},{timeout:5000})
    await page.waitForTimeout(700)
    await page.keyboard.press('d')
    await page.screenshot({path:out+'/'+name+'-'+width+'-scrolled.png'})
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
