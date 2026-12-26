import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const root=process.env.QA_ROOT, lang=process.env.QA_LANG||'es', width=Number(process.env.QA_WIDTH||1440), type=process.env.QA_BROWSER||'chromium', height=width===375?812:900;
const out=process.env.QA_OUTPUT||'evidence';
const routes=lang==='es'?['diseno-web','web-express','portfolio','estudio','contacto','privacidad','aviso-legal']:['websites','express-websites','work','studio','contact','privacy','legal'];
await mkdir(out,{recursive:true});
const browser=await (type==='webkit'?webkit:chromium).launch(type==='chromium'?{args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']}: {});
async function open(page,url){
 const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});assert.equal(response.status(),200);
 await page.locator("main h1").waitFor({state:"attached"});
 await page.evaluate(()=>document.fonts.ready);
}
const font=async page=>page.evaluate(()=>({style:getComputedStyle(document.querySelector('main h1')).fontFamily,status:[...document.fonts].filter(f=>f.family.replace(/["']/g,'')==='Gabarito').map(f=>f.status)}));
const position=async page=>page.evaluate(()=>{const section=document.querySelector('#work'),track=section.querySelector('.work__track'),cards=[...section.querySelectorAll('.case')],stage=section.querySelector('.work__stage');return {scrollY,top:section.getBoundingClientRect().top+scrollY,run:section.offsetHeight-innerHeight,trackLeft:track.getBoundingClientRect().left,trackStyle:getComputedStyle(track).display,stageStyle:getComputedStyle(stage).position,active:section.hasAttribute('data-onda-ready'),sync:section.hasAttribute('data-onda-sync'),rects:cards.map(c=>{const r=c.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,height:r.height,top:r.top,bottom:r.bottom}}),overflow:document.documentElement.scrollWidth>innerWidth+2}});
async function scroll(page,top){
 await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),top);
 await page.waitForTimeout(650);
 const y=await page.evaluate(()=>scrollY);
 if(Math.abs(y-top)>60){
  // The host's existing smooth-scroll provider may finish a pending movement.
  // Use real wheel input when programmatic scroll was not honored.
  await page.mouse.move(width/2,height/2);
  await page.mouse.wheel(0,top-y);
  await page.waitForTimeout(900);
 }
}
try{
 for(const mode of ['normal','reduced','nojs']){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:mode==='reduced'?'reduce':'no-preference',javaScriptEnabled:mode!=='nojs'});
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await open(page,root+lang+'/');
  const f=await font(page);assert(f.style.includes('Gabarito')&&f.status.includes('loaded'),JSON.stringify(f));
  assert.equal(await page.locator('#work .case').count(),3);
  assert.equal(await page.locator('.h02-handoff').count(),0);
  assert.equal(await page.locator('#work .case__link').count(),3);
  const links=await page.locator('#work .case__link').evaluateAll(a=>a.map(e=>e.getAttribute('href')));assert.deepEqual(links,['https://www.dfwlegacygroup.com/','https://printdeptusa.com/','https://www.premiumenergysolutionsinc.com/']);
  assert((await page.locator('#work .case').last().innerText()).includes(lang==='es'?'Website en desarrollo':'Website in development'));
  assert((await page.locator('#work h2').evaluate(e=>getComputedStyle(e).fontFamily)).includes('Gabarito'));
  if(mode==='normal')await page.waitForTimeout(1600);
  let p=await position(page);
  await scroll(page,p.top+10);p=await position(page);
  console.log(JSON.stringify({type,width,lang,mode,p,font:f,errors}));
  assert(!p.overflow);
  const expectedMotion=mode==='normal'&&width>=768&&type!=='webkit'&&await page.evaluate(()=>CSS.supports('animation-timeline: view()')&&CSS.supports('order: sibling-index()'));
  assert.equal(p.active,expectedMotion,JSON.stringify(p));
  if(expectedMotion){
   assert(p.run>100&&p.stageStyle==='sticky'&&p.trackStyle==='flex',JSON.stringify(p));
   assert(p.rects.every(c=>Math.abs(c.width-p.rects[0].width)<3&&Math.abs(c.height-p.rects[0].height)<3),JSON.stringify(p.rects));
   await scroll(page,p.top+p.run*.12);const first=await position(page);
   await scroll(page,p.top+p.run*.78);const last=await position(page);
   assert(last.trackLeft<first.trackLeft-80,JSON.stringify({first,last}));
   await page.screenshot({path:out+'/'+lang+'-work-scroll.png'});
   await scroll(page,p.top+p.run*.2);const reverse=await position(page);
   assert(reverse.trackLeft>last.trackLeft+80,JSON.stringify({last,reverse}));
   // Keep the rotated cards paintable past the former sticky stage's lower edge.
   for(const t of [.22,.5,.75,.95]){
    await scroll(page,p.top+p.run+height*.7*t);
    const exit=await page.evaluate(()=>{
     const stage=document.querySelector('#work .work__stage'), next=document.querySelector('#websites').getBoundingClientRect();
     // Clip the actual rotated rectangle against the viewport, rather than its
     // axis-aligned bounding box, whose lowest corner may be entirely offscreen.
     const clipX=(points,x,keep)=>{
      const result=[];
      for(let i=0;i<points.length;i++){
       const a=points[i],b=points[(i+1)%points.length],inA=keep(a.x,x),inB=keep(b.x,x);
       if(inA)result.push(a);
       if(inA!==inB){const t=(x-a.x)/(b.x-a.x);result.push({x,y:a.y+t*(b.y-a.y)})}
      }
      return result;
     };
     const rects=[...document.querySelectorAll('#work .case')].map(e=>{
      const r=e.getBoundingClientRect(),rotation=getComputedStyle(e).rotate.split(' ').pop(),n=parseFloat(rotation)||0;
      const a=rotation.endsWith('rad')?n:n*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      const cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2,w=e.offsetWidth/2,h=e.offsetHeight/2;
      const polygon=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,y])=>({x:cx+x*c-y*s,y:cy+x*s+y*c}));
      const visible=clipX(clipX(polygon,0,(x,b)=>x>=b),innerWidth,(x,b)=>x<=b);
      return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,rotation,paintTop:visible.length?Math.min(...visible.map(p=>p.y)):null,paintBottom:visible.length?Math.max(...visible.map(p=>p.y)):null};
     });
     return {overflowX:getComputedStyle(stage).overflowX,overflowY:getComputedStyle(stage).overflowY,stageBottom:stage.getBoundingClientRect().bottom,nextTop:next.top,rects,visible:rects.filter(r=>r.paintBottom!==null&&r.paintBottom>0&&r.paintTop<innerHeight),overflow:document.documentElement.scrollWidth>innerWidth+2};
    });
    console.log(JSON.stringify({exit,t,width,type,lang}));
    assert(exit.overflowX==='clip'&&exit.overflowY==='visible'&&!exit.overflow,JSON.stringify(exit));
    assert(exit.visible.every(r=>Math.min(r.paintBottom,height)<=exit.nextTop+3),JSON.stringify(exit));
    if(t===.5)await page.screenshot({path:out+'/'+lang+'-work-exit.png'});
   }
  }else{
   assert(p.stageStyle!=='sticky'&&p.trackStyle==='grid',JSON.stringify(p));
   assert(p.rects.every(c=>Math.abs(c.width-p.rects[0].width)<3&&Math.abs(c.height-p.rects[0].height)<3),JSON.stringify(p.rects));
   await page.screenshot({path:out+'/'+lang+'-'+mode+'-work.png'});
  }
  for(const img of await page.locator('#work img').all()){await img.evaluate(n=>{n.loading='eager'});await img.evaluate(n=>n.decode());assert(await img.evaluate(n=>n.naturalWidth>0))}
  assert(!errors.some(x=>/8b|onda|work-case|Gabarito/i.test(x)),JSON.stringify(errors));
  if(mode==='normal'){
   const h06=page.locator('#h06-title');
   await h06.scrollIntoViewIfNeeded();
   await page.waitForTimeout(800);
   const typography=await h06.evaluate(el=>({tracking:getComputedStyle(el).letterSpacing,chars:[...el.querySelectorAll('.am-char')].map(c=>({tracking:getComputedStyle(c).letterSpacing,padding:parseFloat(getComputedStyle(c).paddingInlineStart)})),overflow:document.documentElement.scrollWidth>innerWidth+2}));
   assert(!typography.overflow&&typography.chars.every(c=>(c.tracking==='normal'||parseFloat(c.tracking)>=0)&&c.padding>0),JSON.stringify(typography));
   await h06.screenshot({path:out+'/'+lang+'-h06-title.png'});
   for(const route of routes){
    await open(page,root+lang+'/'+route+'/');const fh=await font(page);
    const audit=await page.evaluate(()=>({h1:document.querySelectorAll('h1').length,overflow:document.documentElement.scrollWidth>innerWidth+2,robots:document.querySelector('meta[name=robots]').content,allHeadings:[...document.querySelectorAll('main h1,main h2,main h3')].every(e=>getComputedStyle(e).fontFamily.includes('Gabarito'))}));
    assert(fh.status.includes('loaded')&&audit.h1===1&&!audit.overflow&&audit.allHeadings&&audit.robots.includes('noindex'),JSON.stringify({route,fh,audit}));
    if(route.includes('contact'))assert(await page.locator('#project-form button').isDisabled());
    await page.screenshot({path:out+'/'+lang+'-'+route+'.png'});
   }
  }
  await ctx.close();
 }
}finally{await browser.close()}
