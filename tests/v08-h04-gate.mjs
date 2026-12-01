import {chromium,webkit} from "playwright";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,stat,mkdir} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
const root=resolve(process.argv[2]),prefix=process.argv[3].replace(/\/$/,"")+"/";
const shared=prefix.replace("/v08/","/v07/"),sharedRoot=resolve(root,"../v07");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp",".txt":"text/plain",".ttf":"font/ttf",".woff2":"font/woff2"};
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,"http://localhost").pathname;const sharedRequest=path.startsWith(shared);if(!path.startsWith(prefix)&&!sharedRequest){res.writeHead(404).end();return}const activeRoot=sharedRequest?sharedRoot:root,activePrefix=sharedRequest?shared:prefix;let p=resolve(activeRoot,decodeURIComponent(path.slice(activePrefix.length)));if(p!==activeRoot&&!p.startsWith(activeRoot+sep)){res.writeHead(403).end();return}if((await stat(p)).isDirectory())p=resolve(p,"index.html");res.writeHead(200,{"content-type":mime[extname(p)]||"application/octet-stream","cache-control":"no-cache"});res.end(await readFile(p))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));const base=process.env.ATREZZO_ONLINE_BASE||"http://127.0.0.1:"+server.address().port+prefix;
const sharedBase=new URL(shared,base).href;
const results=[];await mkdir("qa-v08",{recursive:true});
try{
for(const [name,engine] of [["chromium",chromium],["webkit",webkit]].filter(([name])=>!process.env.ATREZZO_BROWSER||name===process.env.ATREZZO_BROWSER)){
 const browser=await engine.launch(name==="chromium"?{args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"]}:{});
 try{
 for(const lang of ["en","es"].filter(lang=>!process.env.ATREZZO_LANG||lang===process.env.ATREZZO_LANG))for(const width of [375,768,1024,1440]){
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"no-preference"});
 const errors=[],failed=[],external=[],consoleErrors=[];
 page.on("pageerror",e=>errors.push(String(e)));
 page.on("console",m=>{if(m.type()==="error")consoleErrors.push(m.text().slice(0,300))});
 page.on("response",r=>{if(r.status()>=400)failed.push(r.status()+" "+r.url())});
 page.on("request",r=>{if(!r.url().startsWith(base)&&!r.url().startsWith(sharedBase)&&!r.url().startsWith("data:")&&!r.url().startsWith("blob:"))external.push(r.url())});
 try{
 await page.goto(base+lang+"/",{waitUntil:"load"});
 await page.waitForFunction(()=>document.querySelector("#preview-state")?.textContent.includes("ORIGINAL MOTION")&&document.querySelector("#atrezzo-symbol-canvas-wrap canvas"),{},{timeout:25000});
 await page.waitForFunction(()=>document.querySelector("#work-section")&&document.querySelector("#atz-service-mount canvas"),{},{timeout:25000});
 await page.waitForTimeout(1800);
 const initial=await page.evaluate(()=>({hero:!!document.querySelector("#atrezzo-symbol-canvas-wrap canvas"),work:!!document.querySelector("#work-section"),service:!!document.querySelector("#atz-service-mount canvas"),state:document.querySelector("#preview-state")?.textContent,overflow:document.documentElement.scrollWidth>innerWidth+2,heading:document.querySelector("h1")?.textContent,copy:document.body.innerText.slice(0,3000)}));
 assert(initial.hero&&initial.work&&initial.service);
 const workProjects=await page.evaluate(async()=>{const cfg=JSON.parse(document.getElementById("atz-work-config").textContent),images=[...document.querySelectorAll('#atz-work-mount .atz-project-image img')];await Promise.all(images.map(img=>img.decode()));return {projects:cfg.projects.map(p=>p.title),cards:images.map(img=>{const card=img.closest(".js-work-card-inner").firstElementChild,style=getComputedStyle(card);return {loaded:img.naturalWidth>0,href:img.closest("a").getAttribute("href"),radius:parseFloat(style.borderRadius),overflow:style.overflow,hasTitle:!!card.querySelector("h3")}}),fallback:document.querySelectorAll("#atz-work-fallback article").length};});
 assert.deepEqual(workProjects.projects,["The Legacy Group","Print Dept. USA","Premium Energy Solutions"]);
 assert.deepEqual(workProjects.cards.map(c=>c.href),["https://www.dfwlegacygroup.com/","https://printdeptusa.com/","https://www.premiumenergysolutionsinc.com/"]);
 assert(workProjects.cards.length===3&&workProjects.cards.every(c=>c.loaded&&c.radius>=14&&c.overflow==="hidden"&&c.hasTitle)&&workProjects.fallback===3,"Glass portfolio failed: "+JSON.stringify(workProjects));
 
 await page.evaluate(async()=>{await Promise.all([document.fonts.load('400 16px Inter'),document.fonts.load('500 48px Inter'),document.fonts.load('700 48px Inter')]);await document.fonts.ready;});
 const typeState=await page.evaluate(()=>({fonts:[...document.fonts].filter(f=>f.family.replace(/["']/g,'')==='Inter').map(f=>({family:f.family,status:f.status})),headings:[...document.querySelectorAll('#site-main h1,#site-main h2,#site-main h3')].filter(el=>el.getClientRects().length).map(el=>({tag:el.tagName,text:el.textContent.trim().slice(0,60),family:getComputedStyle(el).fontFamily,weight:getComputedStyle(el).fontWeight})),heroWeight:getComputedStyle(document.querySelector('#hero-section h1')).fontWeight,closingWeight:getComputedStyle(document.querySelector('#h07-title')).fontWeight,body:getComputedStyle(document.body).fontFamily,accent:getComputedStyle(document.querySelector('#hero-section .eyebrow')).fontFamily,overflow:document.documentElement.scrollWidth>innerWidth+2}));
 assert(typeState.fonts.length===1&&typeState.fonts.every(f=>f.status==='loaded'),"Local font loading failed: "+JSON.stringify(typeState.fonts));
 assert(typeState.headings.every(h=>h.family.startsWith('Inter')||h.family.startsWith('"Inter"')),"Heading families inconsistent: "+JSON.stringify(typeState.headings));
 assert(typeState.heroWeight==="500"&&typeState.closingWeight==="700","Typography weight mismatch: "+JSON.stringify(typeState));
 assert(typeState.body.includes('Inter')&&typeState.accent.includes('monospace')&&!typeState.overflow,"Typography geometry failed");
 console.log("TYPOGRAPHY PASS",JSON.stringify({name,lang,width,typeState}));
 const heroLayout=await page.evaluate(()=>{const b=document.querySelector("#hero-section .main-banner"),t=b.querySelector(".hero-top"),f=b.querySelector(".hero-bottom"),r=b.getBoundingClientRect(),tr=t.getBoundingClientRect(),fr=f.getBoundingClientRect();return {margin:parseFloat(getComputedStyle(t).marginTop),left:tr.left-r.left,top:tr.top-r.top,bottom:tr.bottom-r.top,cueTop:fr.top-r.top,heroHeight:r.height,h:innerHeight,overlap:tr.bottom>fr.top+1};});
 assert(heroLayout.margin>0&&!heroLayout.overlap&&heroLayout.top>=0&&heroLayout.cueTop<heroLayout.heroHeight,"Hero text alignment / cue separation failed: "+JSON.stringify(heroLayout));
 await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-hero-position.png`});
 console.log("H01 POSITION PASS",JSON.stringify({name,lang,width,heroLayout}));
 const manifesto=await page.evaluate(()=>{const a=document.querySelector("#hero-section .manifesto-line--primary"),b=document.querySelector("#hero-section .manifesto-line--accent"),p=document.querySelector("#hero-section .home-about #s2-text>p");if(!a||!b||!p)return null;const ar=a.getBoundingClientRect(),br=b.getBoundingClientRect(),pr=p.getBoundingClientRect(),parent=b.closest("h2").getBoundingClientRect();return {a:a.textContent,b:b.textContent,weight:getComputedStyle(b).fontWeight,primarySize:parseFloat(getComputedStyle(a).fontSize),accentSize:parseFloat(getComputedStyle(b).fontSize),color:getComputedStyle(b).color,display:getComputedStyle(b).display,wrap:getComputedStyle(b).whiteSpace,captionFont:getComputedStyle(p).fontFamily,captionRight:pr.right,parentRight:parent.right,below:br.top>=ar.bottom-2,overflow:b.scrollWidth>b.clientWidth+3};});
 assert(manifesto&&manifesto.weight==="800"&&manifesto.accentSize>manifesto.primarySize*1.15&&manifesto.captionFont.includes("monospace")&&manifesto.display==="block"&&manifesto.below&&!manifesto.overflow,"Manifesto layout failed: "+JSON.stringify(manifesto));
 assert(width<1024||manifesto.wrap==="nowrap","Desktop accent must stay on a separate line");
 assert(Math.abs(manifesto.captionRight-manifesto.parentRight)<3,"Caption not aligned right");
 console.log("H01 MANIFESTO PASS",JSON.stringify({name,lang,width,manifesto}));
 assert(!initial.overflow,"Horizontal overflow at entry");
 assert(!new RegExp(['tri','onn'].join(''),'i').test(initial.copy),"Original studio name in visible page");
 assert.equal(await page.locator("html").getAttribute("lang"),lang);
 const menu=page.locator("[data-azn1-menu-trigger]");await menu.click();await page.waitForFunction(()=>document.querySelector("[data-azn1-menu-trigger]").getAttribute("aria-expanded")==="true");
 await page.keyboard.press("Escape");await page.waitForFunction(()=>document.querySelector("[data-azn1-menu-trigger]").getAttribute("aria-expanded")==="false");
 await page.waitForTimeout(900);
 if(width>=768)await page.waitForFunction(()=>{const s=document.querySelector('#work-section');return Number(s.dataset.h02End)>Number(s.dataset.h02Start)},{},{timeout:20000});
 const h02Initial=await page.evaluate(()=>{const s=document.querySelector("#work-section"),cards=[...s.querySelectorAll(".h02-live-edge")],intro=s.querySelector(".atz-work-intro"),first=s.querySelector(".js-work-card:has(.atz-project-image)");return {edges:cards.length,paths:cards.map(c=>c.querySelectorAll("rect.h02-edge-core,rect.h02-edge-glow").length),gradients:cards.map(c=>c.querySelectorAll("radialGradient").length),dashes:cards.some(c=>c.querySelector("[stroke-dasharray]")),intro:intro.offsetWidth/innerWidth,first:first.offsetWidth/innerWidth,visibleCard:first.querySelector('.js-work-card-inner>div').offsetWidth/innerWidth,fade:getComputedStyle(s.querySelector(".h02-film-feather")).backgroundImage,bridgeFade:getComputedStyle(s.querySelector('.atz-work-bridge')).backgroundImage,note:!!intro.querySelector(".h02-intro-note"),start:Number(s.dataset.h02Start),end:Number(s.dataset.h02End)}});
 assert(h02Initial.edges===3&&h02Initial.paths.every(n=>n===4)&&h02Initial.gradients.every(n=>n===4)&&!h02Initial.dashes&&h02Initial.note,"H02 perimeter missing");
 const editorial=await page.evaluate(()=>[...document.querySelectorAll('#work-section .js-work-card-inner>div:has(>.atz-project-image)')].map(card=>{
  const image=card.querySelector('.atz-work-image'),body=card.querySelector('.content-top'),title=body.querySelector('h3'),link=body.querySelector('.atz-work-link'),photo=getComputedStyle(image),r=card.getBoundingClientRect(),b=body.getBoundingClientRect(),l=link.getBoundingClientRect(),mask=photo.maskImage||photo.webkitMaskImage;
  return {fit:photo.objectFit,mask,bodyBackground:getComputedStyle(body.parentElement).backgroundColor,titleSize:parseFloat(getComputedStyle(title).fontSize),cardWidth:r.width,bodyInside:b.left>=r.left-2&&b.right<=r.right+2,linkInside:l.left>=r.left-2&&l.right<=r.right+2&&l.bottom<=r.bottom+2,glow:Number(card.querySelector('.h02-edge-glow').getAttribute('stroke-width')),core:Number(card.querySelector('.h02-edge-core').getAttribute('stroke-width'))};
 }));
 assert(editorial.length===3&&editorial.every(c=>c.fit==='cover'&&c.mask.includes('linear-gradient')&&c.bodyBackground==='rgba(0, 0, 0, 0)'&&c.titleSize>=22&&c.titleSize<=38&&c.bodyInside&&c.linkInside&&c.glow===7&&c.core===1.6),"H02 editorial glass: "+JSON.stringify(editorial));

 const closingAtmosphere=await page.evaluate(()=>{const s=document.querySelector("#work-section"),field=s.querySelector(".h02-film-field"),film=s.querySelector(".h02-film-copy");return {halo:getComputedStyle(field).backgroundImage,plane:getComputedStyle(field,"::before").backgroundImage,decorative:getComputedStyle(field).pointerEvents==="none",title:!!film.querySelector(".h02-film-end h3"),cta:!!film.querySelector("a[href='#websites']")};});
 assert(closingAtmosphere.halo.includes("radial-gradient")&&closingAtmosphere.plane.includes("linear-gradient")&&closingAtmosphere.decorative&&closingAtmosphere.title&&closingAtmosphere.cta,"H02 shared field missing: "+JSON.stringify(closingAtmosphere));
 if(width>=768){
  assert(h02Initial.intro>.30&&h02Initial.intro<.34&&h02Initial.first>.66&&h02Initial.first<.70,"H02 composition: "+JSON.stringify(h02Initial));
  assert(h02Initial.visibleCard>=.45&&h02Initial.visibleCard<=.47,"H02 visible card size: "+JSON.stringify(h02Initial));
  assert(h02Initial.fade.includes("linear-gradient")&&h02Initial.bridgeFade.includes("linear-gradient"),"H02 background fusion missing");
  assert(Number.isFinite(h02Initial.start)&&h02Initial.end>h02Initial.start,"Original work scroll trigger missing");
  const seekWork=async p=>{await page.evaluate(y=>scrollTo(0,y),h02Initial.start+(h02Initial.end-h02Initial.start)*p);await page.waitForFunction(p=>Math.abs(Number(document.querySelector("#work-section").dataset.h02Progress)-p)<.035,p,{timeout:15000});await page.waitForTimeout(700);return page.evaluate(()=>{const s=document.querySelector("#work-section"),a=s.querySelector(".h02-live-edge"),light=a.querySelector("radialGradient"),plane=getComputedStyle(s.querySelector(".h02-film-field"),"::before");return {p:Number(s.dataset.h02Progress),offset:Number(a.dataset.h02Phase),light:[light.getAttribute("cx"),light.getAttribute("cy")].join(","),plane:plane.transform,overflow:document.documentElement.scrollWidth>innerWidth+2}})};
  const first=await seekWork(.025);await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-glass-portfolio.png`});
  const advance=await seekWork(.19),back=await seekWork(.025);
  assert(advance.offset>first.offset+50&&advance.light!==first.light&&advance.plane!==first.plane&&Math.abs(back.offset-first.offset)<55&&!advance.overflow,"H02 scroll and reverse: "+JSON.stringify({first,advance,back}));
  const filmState=async p=>{await seekWork(p);return page.evaluate(()=>{const s=document.querySelector("#work-section"),field=s.querySelector(".h02-film-field"),end=s.querySelector(".h02-film-end"),next=s.querySelector(".h02-film-next"),r=field.getBoundingClientRect();return {fieldX:r.x,fieldWidth:r.width,track:parseFloat(getComputedStyle(s.firstElementChild).opacity),end:parseFloat(getComputedStyle(end).opacity),next:parseFloat(getComputedStyle(next).opacity),endVisible:getComputedStyle(end).visibility,nextVisible:getComputedStyle(next).visibility,endInert:end.inert,nextInert:next.inert,blue:parseFloat(getComputedStyle(s.querySelector(".h02-film-blue")).opacity),overflow:document.documentElement.scrollWidth>innerWidth+2};});};
  const ending=await filmState(.78);await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-h02-end.png`});
  const handoff=await filmState(.99);await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-h02-handoff.png`});
  const reverse=await filmState(.78);
  assert(ending.track<.01&&ending.end>.9&&ending.next<.01&&!ending.endInert&&ending.nextInert,"H02 end frame failed: "+JSON.stringify(ending));
  assert(handoff.track<.01&&handoff.end<.01&&handoff.next>.9&&handoff.endInert&&!handoff.nextInert&&handoff.blue>ending.blue,"H02 handoff failed: "+JSON.stringify(handoff));
  assert(Math.abs(ending.fieldX-handoff.fieldX)<2&&Math.abs(handoff.fieldWidth-width)<3&&reverse.end>.9&&reverse.next<.01&&!handoff.overflow,"H02 continuous field/reverse failed: "+JSON.stringify({ending,handoff,reverse}));
 }
 const service=await page.locator(".atz-service-kinetic").evaluate(el=>({top:el.getBoundingClientRect().top+scrollY,height:el.offsetHeight}));
 await page.evaluate(y=>window.scrollTo(0,y),service.top+900*3);
 await page.waitForTimeout(1800);
 const frame=await page.evaluate(()=>{const c=document.querySelector("#atz-service-mount #c");return {w:c?.width,h:c?.height,scroll:scrollY,text:document.querySelector("#atz-service-mount")?.innerText.slice(0,1500)}});
 assert(frame.w>0&&frame.h>0,"Real original frame canvas missing");
 await page.evaluate(y=>window.scrollTo(0,y),Math.max(0,service.top+900));
 await page.waitForTimeout(1300);
 assert(!new RegExp(['tri','onn'].join(''),'i').test(frame.text||""),"Original studio copy in services");

// H03 handoff: actual WebGL source is still the single original bridge canvas.
// The second canvas must be a live 2D projection, not another WebGL instance.
const gotoScene=async(id)=>{await page.evaluate(id=>{const el=document.getElementById(id);window.scrollTo(0,el.getBoundingClientRect().top+scrollY+8)},id);await page.waitForFunction(id=>{const r=document.getElementById(id).getBoundingClientRect();return Math.abs(r.top)<90},id,{timeout:15000});};
const sample=async()=>page.evaluate(()=>{const c=document.getElementById("atz-v07-field"),src=document.querySelector("#atz-service-mount .atz-galaxy"),temp=document.createElement("canvas");temp.width=temp.height=32;const x=temp.getContext("2d");x.drawImage(c,0,0,32,32);const pixels=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let energy=0;for(let i=0;i<pixels.length;i+=4)energy+=pixels[i]+pixels[i+1]+pixels[i+2]+pixels[i+3];return {frame:Number(c.dataset.frame||0),rendered:c.dataset.rendered,source:src?.dataset.rendered,energy,blend:Number(getComputedStyle(document.getElementById("atz-offers")).getPropertyValue("--atz-blend")),layers:[...document.querySelectorAll("#express [data-depth],#custom [data-depth]")].map(el=>getComputedStyle(el).transform),overflow:document.documentElement.scrollWidth>innerWidth+2,viewport:document.querySelector(".atz-v07-viewport").getBoundingClientRect().top,sourceCount:document.querySelectorAll("#atz-service-mount .atz-galaxy").length,mirrorIs2D:!!c.getContext("2d")};});
await gotoScene("express");
await page.waitForFunction(()=>document.getElementById("atz-v07-field")?.dataset.rendered==="true",{},{timeout:20000});
await page.waitForTimeout(2300);
const express=await sample();await page.waitForTimeout(650);const express2=await sample();
assert(express.source==="true"&&express.rendered==="true"&&express.energy>0,"No live original particle projection: "+JSON.stringify(express));
assert(express2.frame>express.frame&&express2.layers[0]!==express.layers[0],"No active original frames or foreground motion");
assert(express.sourceCount===1&&express.mirrorIs2D&&express.layers.length===6,"Unexpected renderer or layer count");await page.waitForFunction(()=>[...document.querySelectorAll("#express img[data-depth]")].every(x=>x.complete&&x.naturalWidth>0));
assert(express.blend<.3&&!express.overflow,"Express color/layout incorrect: "+JSON.stringify(express));
assert(await page.locator("#express [data-atz-id='ATZ-MOT-008'] .ty-unit").count()>0,"Exact typography missing");
assert(await page.locator("#express .mi-cta").isVisible());
await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-express.png`});
await gotoScene("custom");await page.waitForTimeout(2400);const custom=await sample();
assert(custom.blend>.85&&custom.frame>express2.frame&&custom.energy>0&&!custom.overflow,"Custom handoff failed: "+JSON.stringify(custom));
assert(custom.layers[4]!==express.layers[4],"Custom planes did not update");
assert(await page.locator("#custom [data-atz-id='ATZ-MOT-008'] .ty-unit").count()>0);
assert(await page.locator("#custom .mi-cta").isVisible());await page.waitForFunction(()=>[...document.querySelectorAll("#custom img[data-depth]")].every(x=>x.complete&&x.naturalWidth>0));

// Owner-authorized Custom composition revision. DOM order and mobile layout stay unchanged.
const composition=await page.evaluate(()=>{
 const rect=(id,sel)=>{const r=document.querySelector(id+" "+sel).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width}};
 return {expressCopy:rect("#express",".atz-v07-copy"),expressArt:rect("#express",".atz-v07-art"),customCopy:rect("#custom",".atz-v07-copy"),customArt:rect("#custom",".atz-v07-art"),viewport:innerWidth};
});
if(width>=768){
 assert(composition.customArt.right<=composition.customCopy.left+2,"Custom artwork must be left of its copy: "+JSON.stringify(composition));
 assert(composition.expressCopy.right<=composition.expressArt.left+2,"Express composition must remain unchanged");
 assert(composition.customArt.left>=-2&&composition.customCopy.right<=width+2,"Custom composition outside viewport");
}else{
 assert(composition.customCopy.bottom<=composition.customArt.top+2,"Mobile must retain copy-first reading order");
}
console.log("H03D COMPOSITION PASS",JSON.stringify({name,lang,width,artLeft:width>=768}));
await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-custom.png`});
await gotoScene("express");await page.waitForTimeout(900);const reverse=await sample();
assert(reverse.blend<.3&&reverse.frame>custom.frame&&reverse.energy>0,"Reverse handoff failed: "+JSON.stringify(reverse));
const stack=await page.evaluate(()=>{const a=document.getElementById("express").getBoundingClientRect(),b=document.getElementById("custom").getBoundingClientRect();return b.top>=a.bottom-2});
assert(stack,"Offers are not sequential independent scenes");
console.log("H03 PASS",JSON.stringify({name,lang,width,expressEnergy:express.energy,customEnergy:custom.energy,blend:[express.blend,custom.blend,reverse.blend],layers:express.layers.length}));


 // H04: exact Editorial Journey selects the nearest chapter, forward and reverse.
 await page.waitForFunction(()=>document.querySelector("#method [data-am-journey]")?.hasAttribute("data-am-ready"));
 const seekChapter=async(i)=>{
   // A viewport resize can change the preceding sticky sections' heights during
   // layout. Recalculate the native scroll target, without weakening the assertion.
   let reached=false;
   for(let attempt=0;attempt<3&&!reached;attempt++){
     await page.evaluate(i=>{const el=document.querySelectorAll("#method [data-am-journey-step]")[i];window.scrollTo(0,el.getBoundingClientRect().top+scrollY-innerHeight*.4)},i);
     try{
       await page.waitForFunction(i=>{const el=document.querySelectorAll("#method [data-am-journey-step]")[i];return Math.abs(el.getBoundingClientRect().top-innerHeight*.4)<80},i,{timeout:5000});
       reached=true;
     }catch(e){if(e.name!=="TimeoutError")throw e;}
   }
   assert(reached,"Chapter scroll target not reached: "+JSON.stringify(await page.evaluate(i=>({chapter:i,top:document.querySelectorAll("#method [data-am-journey-step]")[i].getBoundingClientRect().top,scrollY,innerHeight}),i)));
   if(width>1100){
    await page.waitForFunction(i=>{const frames=[...document.querySelectorAll("#method [data-am-journey-frame]")];return frames[i].classList.contains("am-active")&&frames.filter(x=>x.classList.contains("am-active")).length===1&&document.querySelector("#method [data-am-journey-counter]").textContent===String(i+1).padStart(2,"0")},i,{timeout:10000});
   }else{
    assert(await page.locator("#method [data-am-journey-step]").nth(i).locator(".am-step-image").isVisible(),"Mobile chapter image hidden");
   }
   await page.waitForTimeout(1050);
   await page.waitForFunction(i=>{
     const step=document.querySelectorAll("#method [data-am-journey-step]")[i];
     const art=innerWidth>1100?document.querySelectorAll("#method [data-am-journey-frame]")[i]:step.querySelector(".am-step-image");
     return !!art&&[...art.querySelectorAll("img")].every(img=>img.complete&&img.naturalWidth>0);
   },i,{timeout:15000});
   const state=await page.evaluate(i=>{const step=document.querySelectorAll("#method [data-am-journey-step]")[i],art=innerWidth>1100?document.querySelectorAll("#method [data-am-journey-frame]")[i]:step.querySelector(".am-step-image");const r=art.getBoundingClientRect();return {title:step.querySelector("h3").textContent,art:[r.width,r.height],ready:[...art.querySelectorAll("img")].every(x=>x.complete&&x.naturalWidth>0),overflow:document.documentElement.scrollWidth>innerWidth+2,sticky:getComputedStyle(document.querySelector("#method .am-journey__sticky")).position,active:document.querySelector("#method [data-am-journey-counter]").textContent};},i);
   assert(state.art[0]>0&&state.art[1]>0&&state.ready&&!state.overflow,JSON.stringify(state));
   if(width>1100)assert(state.sticky==="sticky"&&state.active===String(i+1).padStart(2,"0"));
   return state;
 };
 for(const i of [0,1,2,1,0]){
   const chapter=await seekChapter(i);
   assert(chapter.title.length>0);
   if(i===2||i===0||i===1)await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-h04-${i+1}.png`});
 }
 assert(await page.locator("#method .mi-cta").isVisible());
 assert.equal(await page.locator("#method .mi-cta").getAttribute("href"),"#websites");
 assert(await page.locator("#websites").count()>0);
 console.log("H04 PASS",JSON.stringify({name,lang,width,chapters:3,reversible:true}));
 // Additional short-height checks only at desktop/mobile extremes. Preserve the approved runtime.
 if(width===375||width===1440){
   const height=width===375?600:560;
   await page.setViewportSize({width,height});
   await page.waitForTimeout(800);
   for(const i of [0,1,2,0]){
     await seekChapter(i);
     const geometry=await page.evaluate(i=>{
       const step=document.querySelectorAll("#method [data-am-journey-step]")[i];
       const art=innerWidth>1100?document.querySelectorAll("#method [data-am-journey-frame]")[i]:step.querySelector(".am-step-image");
       const board=art.querySelector(".h04-board"),h=step.querySelector("h3");
       const a=art.getBoundingClientRect(),b=board.getBoundingClientRect(),t=h.getBoundingClientRect();
       return {artWidth:a.width,artHeight:a.height,boardWidth:b.width,boardHeight:b.height,titleWidth:t.width,titleHeight:t.height,withinHorizontal:a.left>=-2&&a.right<=innerWidth+2&&t.left>=-2&&t.right<=innerWidth+2,overflow:document.documentElement.scrollWidth>innerWidth+2};
     },i);
     assert(geometry.artWidth>0&&geometry.artHeight>0&&geometry.boardWidth>0&&geometry.boardHeight>0&&geometry.titleWidth>0&&geometry.titleHeight>0&&geometry.withinHorizontal&&!geometry.overflow,JSON.stringify(geometry));
     await page.screenshot({path:`qa-v08/${name}-${lang}-${width}x${height}-h04-${i+1}.png`});
   }
   console.log("H04 SHORT HEIGHT PASS",JSON.stringify({name,lang,width,height,chapters:3,reversible:true}));
 }


 // H05: the approved native parallax supplies the same scroll progress to four SVG connections.
 await page.setViewportSize({width,height:900});
 const h05state=async()=>page.evaluate(()=>{
   const root=document.querySelector("#creative"),media=root.querySelector("[data-am-parallax]"),art=media.firstElementChild;
   const svg=[...art.querySelectorAll("svg.h05-graph")].find(s=>getComputedStyle(s).display!=="none");
   return {scale:Number(art.style.getPropertyValue("--am-scale")),offsets:[...svg.querySelectorAll(".h05-live")].map(p=>parseFloat(getComputedStyle(p).strokeDashoffset)),pulses:[...svg.querySelectorAll(".h05-pulse")].map(p=>({opacity:Number(getComputedStyle(p).opacity),offset:parseFloat(getComputedStyle(p).strokeDashoffset)})),depth:getComputedStyle(svg.querySelector(".h05-dust--far")).transform,nearDepth:getComputedStyle(svg.querySelector(".h05-dust--near")).transform,drift:getComputedStyle(svg.querySelector(".h05-drift")).animationName,stars:svg.querySelectorAll(".h05-dust circle").length,backgroundMark:!!svg.querySelector(".h05-depth-symbol"),visible:!!svg.getBoundingClientRect().width,overflow:document.documentElement.scrollWidth>innerWidth+2,ready:media.hasAttribute("data-am-ready")};
 });
 await page.waitForFunction(()=>document.querySelector("#creative [data-am-parallax]")?.hasAttribute("data-am-ready"));
 const h05seek=async(fraction)=>{
   await page.evaluate(f=>{const m=document.querySelector("#creative [data-am-parallax]");const r=m.getBoundingClientRect();window.scrollTo(0,r.top+scrollY-innerHeight+f*(innerHeight+r.height))},fraction);
   await page.waitForTimeout(900);
   return h05state();
 };
 const early=await h05seek(.1),middle=await h05seek(.38),late=await h05seek(.8),back=await h05seek(.1);
 assert(middle.pulses.length===4&&middle.pulses.some(p=>p.opacity>.1)&&middle.pulses.every(p=>Number.isFinite(p.offset)),"H05 traveling light missing: "+JSON.stringify(middle));
 assert(early.depth!==late.depth&&early.nearDepth!==late.nearDepth&&late.depth!==late.nearDepth,"H05 depth layers are not scroll-responsive");
 assert(!middle.backgroundMark&&middle.stars>=140&&middle.drift==="h05-stars-far","H05 open starfield not active");
 const completed=await h05seek(.98);
 assert(completed.pulses.every(p=>p.opacity<.05),"H05 highlight should fade after connection completes");
 assert(early.ready&&early.visible&&!early.overflow&&late.visible&&!late.overflow,"H05 geometry failed");
 assert(late.scale>early.scale&&back.scale<late.scale,"H05 parallax not reversible");
 assert(early.offsets.length===4&&early.offsets.every(Number.isFinite)&&late.offsets.every(Number.isFinite)&&back.offsets.every(Number.isFinite),"H05 SVG traces missing");
 assert(late.offsets.every((v,i)=>v<early.offsets[i])&&back.offsets.every((v,i)=>v>late.offsets[i]),"H05 connections not reversible: "+JSON.stringify({early,late,back}));
 await h05seek(.65);
 assert(await page.locator("#creative .h05-end a[href='#websites']").isVisible());
 await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-h05.png`});
 console.log("H05 PASS",JSON.stringify({name,lang,width,early,late,back}));


 // H06: one composition, reversible alignment, temporary guide layer, original text scrub.
 await page.waitForFunction(()=>document.querySelector("#studio .h06-composition")?.hasAttribute("data-h06-progress"));
 const h06seek=async(p)=>{
   await page.evaluate(p=>{const r=document.querySelector("#studio .h06-figure").getBoundingClientRect();window.scrollTo(0,r.top+scrollY-innerHeight*(.88-p*.76))},p);
   await page.waitForTimeout(850);
   return page.evaluate(()=>{const scene=document.querySelector("#studio .h06-composition"),svg=[...scene.querySelectorAll(".h06-graph")].find(s=>getComputedStyle(s).display!=="none");return {progress:Number(scene.dataset.h06Progress),align:Number(scene.style.getPropertyValue("--h06-align")),guide:Number(getComputedStyle(svg.querySelector(".h06-guide")).opacity),result:Number(getComputedStyle(svg.querySelector(".h06-result")).opacity),pieces:[...svg.querySelectorAll(".h06-piece")].map(p=>getComputedStyle(p).transform),overflow:document.documentElement.scrollWidth>innerWidth+2};});
 };
 const loose=await h06seek(.08),aligning=await h06seek(.48),resolved=await h06seek(.98),rewind=await h06seek(.08);
 assert(loose.pieces.length===4&&loose.align<.1&&aligning.align>loose.align&&resolved.align>.95&&rewind.align<.15,"H06 alignment failed "+JSON.stringify({loose,aligning,resolved,rewind}));
 assert(aligning.guide>.5&&resolved.guide<.05&&resolved.result>.95,"H06 guide / result failed");
 assert(loose.pieces.some((p,i)=>p!==resolved.pieces[i])&&!resolved.overflow,"H06 geometry failed");
 await h06seek(.48);await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-h06-aligning.png`});
 await h06seek(.98);await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-h06-resolved.png`});
 await page.locator("#h06-title").scrollIntoViewIfNeeded();await page.waitForTimeout(700);
 assert(await page.locator("#h06-title[data-am-ready]").count()===1,"H06 original text scrub missing");
 console.log("H06 PASS",JSON.stringify({name,lang,width,loose,aligning,resolved,rewind}));


 // H07: real CSS perspective, independent readable CTA, native footer destination.
 await page.waitForFunction(()=>document.querySelector("#contact")?.hasAttribute("data-h07-progress"));
 const h07seek=async(p)=>{
   await page.evaluate(p=>{const r=document.querySelector("#contact").getBoundingClientRect();const start=r.top+scrollY-innerHeight*.94,end=(document.scrollingElement||document.documentElement).scrollHeight-innerHeight;window.scrollTo(0,start+(end-start)*p)},p);
   await page.waitForTimeout(700);
   return page.evaluate(()=>{const s=document.querySelector("#contact"),a=s.querySelector(".mi-cta"),r=a.getBoundingClientRect();return {progress:Number(s.dataset.h07Progress),zoom:Number(s.dataset.h07Zoom),follow:parseFloat(s.querySelector(".h07-space").style.getPropertyValue("--h07-follow")),planes:[...s.querySelectorAll(".h07-plane")].map(el=>({z:parseFloat(el.style.getPropertyValue("--z")),alpha:Number(getComputedStyle(el).opacity),matrix:getComputedStyle(el).transform})),perspective:getComputedStyle(s.querySelector(".h07-space")).perspective,remaining:Math.max(0,(document.scrollingElement||document.documentElement).scrollHeight-innerHeight-scrollY),cta:r.width>0&&r.height>0&&r.left>=-2&&r.right<=innerWidth+2,overflow:document.documentElement.scrollWidth>innerWidth+2};});
 };
 const enter=await h07seek(.1),through=await h07seek(.65),nearEnd=await h07seek(.9),atEnd=await h07seek(1),returning=await h07seek(.1);
 assert(nearEnd.progress<.98&&atEnd.progress>.99&&atEnd.remaining<3&&atEnd.zoom>nearEnd.zoom&&nearEnd.zoom>through.zoom&&atEnd.planes[0].z>nearEnd.planes[0].z&&nearEnd.planes[0].z>through.planes[0].z&&atEnd.follow>=nearEnd.follow,"H07 must continue to the actual document bottom: "+JSON.stringify({through,nearEnd,atEnd}));
 await h07seek(.9);await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-h07-handoff.png`});
 assert(enter.planes.length===5&&enter.planes[0].alpha>0&&through.planes[0].alpha>0&&enter.perspective!=="none"&&through.planes[0].z>enter.planes[0].z&&returning.planes[0].z<through.planes[0].z,"H07 depth/reverse failed");
 assert(enter.cta&&through.cta&&!through.overflow&&through.planes.some(p=>p.alpha>0),"H07 visibility/geometry failed");
 const closingCTA=page.locator("#contact .mi-cta");
 assert.equal(await closingCTA.getAttribute("href"),"mailto:atrezzostudiosv@gmail.com");
 await closingCTA.scrollIntoViewIfNeeded();
 await closingCTA.focus();
 assert(await closingCTA.evaluate(el=>el===document.activeElement));
 await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-h07.png`});
 await page.locator("#footer").scrollIntoViewIfNeeded();await page.waitForTimeout(500);
 assert(await page.locator("#h07-contact-preview").isVisible());
 assert.equal(await page.locator("#footer .h07-email").getAttribute("href"),"mailto:atrezzostudiosv@gmail.com");
 assert(await page.locator("#footer .h07-footer-bottom").textContent().then(t=>t.includes("© 2026")));
 assert.equal(await page.locator(".preview-label").isVisible(),false);
 assert.equal(await page.locator("#hero-section .hero-top .atz-mi").isVisible(),false);
 const footerState=await page.evaluate(()=>{const f=document.querySelector("#footer"),m=f.querySelector(".h07-footer-main"),b=f.querySelector(".h07-footer-bottom"),s=getComputedStyle(f),inner=f.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight);return {inner,main:m.getBoundingClientRect().width,bottom:b.getBoundingClientRect().width,links:[...f.querySelectorAll(".h07-social")].map(a=>({href:a.getAttribute("href"),target:a.target,rel:a.rel})),overflow:document.documentElement.scrollWidth>innerWidth+2,text:f.textContent};});
 assert(Math.abs(footerState.main-footerState.inner)<3&&Math.abs(footerState.bottom-footerState.inner)<3&&!footerState.overflow,"Footer must fill content width: "+JSON.stringify(footerState));
 assert.deepEqual(footerState.links.map(a=>a.href),["https://www.instagram.com/atrezzostudios/","https://www.facebook.com/atrezzostudios"]);
 assert(footerState.links.every(a=>a.target==="_blank"&&a.rel.includes("noopener"))&&!/contact details will be connected|datos de contacto se conectarán/.test(footerState.text),"Footer social links and copy");
 await page.screenshot({path:`qa-v08/${name}-${lang}-${width}-footer.png`});
 console.log("H07 PASS",JSON.stringify({name,lang,width,enter,through,nearEnd,atEnd,returning}));

 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert.deepEqual(external,[]);
 assert.deepEqual(consoleErrors,[]);
 results.push({name,lang,width,hero:initial.hero,work:initial.work,service:initial.service,frame});
 console.log("PASS",JSON.stringify({name,lang,width,hero:initial.hero,work:initial.work,service:initial.service,frame:[frame.w,frame.h]}));
 }catch(e){console.error("FAIL",name,lang,width,JSON.stringify({errors,failed,external,consoleErrors,status:await page.locator("#preview-state").textContent().catch(()=>null),dom:await page.evaluate(()=>({canvas:[...document.querySelectorAll("canvas")].map(c=>[c.id,c.width,c.height]),work:!!document.querySelector("#work-section"),text:document.body.innerText.slice(0,1000)})).catch(()=>null)}));throw e}
 finally{await page.close()}
 }
 for(const fallbackLang of ["en","es"].filter(lang=>!process.env.ATREZZO_LANG||lang===process.env.ATREZZO_LANG)){
 const reduced=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
 try{await reduced.goto(base+fallbackLang+"/");await reduced.waitForFunction(expected=>document.querySelector("#preview-state")?.textContent.includes(expected),fallbackLang==="es"?"Movimiento reducido":"Reduced motion");assert(await reduced.locator("h1").isVisible());assert(await reduced.locator("#atz-work-fallback").isVisible());assert(await reduced.locator("#atz-offers").isVisible());assert(await reduced.locator("#express h3").isVisible());assert(await reduced.locator("#custom .mi-cta").isVisible());assert(await reduced.locator("#creative .h05-graph--desktop").isVisible());assert(await reduced.locator("#studio .h06-graph--desktop").isVisible());assert.equal(await reduced.locator("#studio .h06-graph--desktop .h06-guide").evaluate(el=>Number(getComputedStyle(el).opacity)),0);assert(await reduced.locator("#h06-title").isVisible());assert(await reduced.locator("#contact .mi-cta").isVisible());assert(await reduced.locator("#footer").isVisible());assert.equal(await reduced.locator("#contact[data-h07-continuous]").count(),0);assert.equal(await reduced.locator("#contact .h07-plane").count(),5);assert.equal(await reduced.locator("#contact .mi-cta").getAttribute("href"),"mailto:atrezzostudiosv@gmail.com");assert.equal(await reduced.locator("#creative .h05-graph--desktop .h05-drift").first().evaluate(el=>getComputedStyle(el).animationName),"none");assert.equal(await reduced.locator("#creative .h05-graph--desktop .h05-pulse").first().evaluate(el=>Number(getComputedStyle(el).opacity)),0);assert.equal(await reduced.locator("#creative .h05-graph--desktop .h05-live").first().evaluate(el=>parseFloat(getComputedStyle(el).strokeDashoffset)),0);for(const el of await reduced.locator("#method .am-step-image").all())assert(await el.isVisible());assert.equal(await reduced.locator("#atz-v07-field").isVisible(),false)}finally{await reduced.close()}
 const nojs=await browser.newPage({viewport:{width:1440,height:900},javaScriptEnabled:false});
 try{await nojs.goto(base+fallbackLang+"/");assert(await nojs.locator("h1").isVisible());assert(await nojs.locator(".atz-nav-fallback").isVisible());for(const el of await nojs.locator("#method .am-step-image").all())assert(await el.isVisible());assert(await nojs.locator("#atz-offers").isVisible());assert(await nojs.locator("#express h3").isVisible());assert(await nojs.locator("#custom .mi-cta").isVisible());assert(await nojs.locator("#creative .h05-graph--desktop").isVisible());assert(await nojs.locator("#studio .h06-graph--desktop").isVisible());assert.equal(await nojs.locator("#studio .h06-graph--desktop .h06-guide").evaluate(el=>Number(getComputedStyle(el).opacity)),0);assert(await nojs.locator("#h06-title").isVisible());assert(await nojs.locator("#contact .mi-cta").isVisible());assert(await nojs.locator("#footer").isVisible());assert.equal(await nojs.locator("#contact[data-h07-continuous]").count(),0);assert.equal(await nojs.locator("#contact .h07-plane").count(),5);assert.equal(await nojs.locator("#contact .mi-cta").getAttribute("href"),"mailto:atrezzostudiosv@gmail.com");assert.equal(await nojs.locator("#creative .h05-graph--desktop .h05-drift").first().evaluate(el=>getComputedStyle(el).animationName),"none");assert.equal(await nojs.locator("#creative .h05-graph--desktop .h05-pulse").first().evaluate(el=>Number(getComputedStyle(el).opacity)),0);assert.equal(await nojs.locator("#creative .h05-graph--desktop .h05-live").first().evaluate(el=>parseFloat(getComputedStyle(el).strokeDashoffset)),0)}finally{await nojs.close()}
 console.log("H04 FALLBACK PASS",JSON.stringify({name,lang:fallbackLang,reducedMotion:true,noJS:true}));
 }
 }finally{await browser.close()}
}
console.log("V08 H04 integration gate passed",results.length);
}finally{await new Promise(r=>server.close(r))}
