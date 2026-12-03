import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const base='http://127.0.0.1:4173/'
for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,500))}
const hash=b=>createHash('sha256').update(b).digest('hex')
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch(name==='chromium'?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}: {})
 try{
  for(const width of [375,768,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}})
   const errors=[],failed=[],textures=new Set()
   page.on('pageerror',e=>errors.push(String(e)))
   page.on('console',m=>{if(m.type()==='error'&&/Engine initialization|THREE|WebGL|shader/i.test(m.text()))errors.push(m.text());if(m.type()==='warning'&&/Texture failed to load/.test(m.text()))errors.push(m.text())})
   page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)failed.push(r.status()+' '+r.url());if(r.url().startsWith(base)&&/\.webp(?:\?|$)/.test(r.url())&&r.ok())textures.add(r.url())})
   try{
    await page.goto(base,{waitUntil:'load'})
    await page.waitForFunction(()=>!document.body.classList.contains('loading')&&document.querySelector('.webgl')?.width>0&&document.querySelector('.velocity-visualizer'),{},{timeout:20000})
    await page.waitForTimeout(1000)
    const canvas=page.locator('canvas.webgl')
    const before=hash(await canvas.screenshot())
    await page.keyboard.press('d')
    await page.mouse.move(width/2,450)
    await page.mouse.wheel(0,800)
    await page.waitForFunction(()=>Number(document.querySelector('.velocity-visualizer__value')?.textContent)>0.001,{},{timeout:5000})
    await page.waitForTimeout(700)
    const after=hash(await canvas.screenshot())
    await page.mouse.wheel(0,-800)
    await page.waitForFunction(()=>Number(document.querySelector('.velocity-visualizer__value')?.textContent)<-0.001,{},{timeout:5000})
    assert(before!==after,'Canvas did not change')
    assert.equal(textures.size,5,'Missing reference textures')
    assert.deepEqual(errors,[]);assert.deepEqual(failed,[])
    console.log(JSON.stringify({name,width,assets:textures.size,forward:true,reverse:true,canvasChanged:true}))
   }finally{await page.close()}
  }
 }finally{await browser.close()}
}
