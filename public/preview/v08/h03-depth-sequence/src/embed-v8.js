import { Engine } from '@/Experience/Engine'
const engine=new Engine(document.querySelector('.webgl'))
const session=new URLSearchParams(location.search).get('session')||''
engine.renderer.setPixelRatio(1)
let disposed=false
const notify=type=>parent.postMessage({type,session},location.origin)
// Integration adapter: keep the original camera/renderer and replace only input binding.
// The surrounding Home already owns the scroll pin; this child never intercepts input.
engine.scroll.bindEvents=()=>{}
let ready=false, last=null
function apply({progress,active}){
 if(!ready||disposed)return
 const p=Math.max(0,Math.min(1,Number(progress)||0))
 const scroll=engine.scroll
 scroll.scrollTarget=scroll.scrollFromCameraZ(scroll.maxCameraZ)+(scroll.scrollFromCameraZ(scroll.minCameraZ)-scroll.scrollFromCameraZ(scroll.maxCameraZ))*p
 if(active&&!document.hidden){
   if(!engine.isRunning){scroll.scrollCurrent=scroll.scrollTarget;scroll.previousScrollCurrent=scroll.scrollCurrent;engine.start()}
 }else{
   engine.isRunning=false
   if(engine.animationFrameRequestId!==null){cancelAnimationFrame(engine.animationFrameRequestId);engine.animationFrameRequestId=null}
 }
 document.documentElement.dataset.h03Active=String(engine.isRunning)
 document.documentElement.dataset.h03Progress=p.toFixed(5)
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='atz-h03-progress-v8'||e.data.session!==session)return
 last=e.data;apply(last)
})
document.addEventListener('visibilitychange',()=>{if(last)apply(last)})
window.addEventListener('pagehide',event=>{engine.isRunning=false;if(engine.animationFrameRequestId!==null){cancelAnimationFrame(engine.animationFrameRequestId);engine.animationFrameRequestId=null}if(!event.persisted){disposed=true;try{if(engine.isInitialized)engine.dispose();engine.renderer.dispose();engine.renderer.forceContextLoss()}catch{}}})
window.addEventListener('pageshow',()=>{if(last)apply(last)})
engine.canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();engine.isRunning=false;if(engine.animationFrameRequestId!==null){cancelAnimationFrame(engine.animationFrameRequestId);engine.animationFrameRequestId=null}if(!disposed)notify('atz-h03-failed-v8')})
try {
 await engine.init()
 ready=true
 engine.isRunning=false
 if(engine.animationFrameRequestId!==null){cancelAnimationFrame(engine.animationFrameRequestId);engine.animationFrameRequestId=null}
 if(last)apply(last)
 if(!disposed)notify('atz-h03-ready-v8')
}catch(error){console.error('H03 depth initialization failed',error);if(!disposed)notify('atz-h03-failed-v8')}
