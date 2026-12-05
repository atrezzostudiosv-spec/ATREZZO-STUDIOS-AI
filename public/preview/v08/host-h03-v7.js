/* ATREZZO-owned integration host. The private original module IDs are resolved
   from the user's pinned archive by build.py; no captured engine in this file. */
(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push([document.currentScript,999001,e=>{
 'use strict';
 const React=e.i(71645), h=React.createElement, {createRoot}=e.r(88014);
 const {TransitionProvider,useTransition}=e.i(53477);
 const {SiteSoundProvider}=e.i(42936);
 const ScrollProvider=e.i(4173).default;
 const Hero=e.i(54377).default, Reveal=e.i(91092).default, Vision=e.i(72959).default;
 const {ScrollTrigger}=e.i(83495);
 const {createPortal}=e.r(18800);
 const {useTransitionReady}=e.i(62749);
 const es=document.documentElement.lang==='es';
 const t=(en,sp)=>es?sp:en;
 const ids=['s1-headline','s1-cta','s1-scroll','s1-stats','s1-box','s1-sub'];
 const arrow=()=>h('span',{className:'mi-arrow','aria-hidden':true},h('span',null,'↗'),h('span',null,'↗'));
 const cta=(label,href)=>h('a',{className:'mi-cta',href},label,arrow());
 function Ready(){const {markLoaderComplete}=useTransition();React.useEffect(()=>{markLoaderComplete();},[markLoaderComplete]);return null;}
 function HeroHost(){return h('div',{id:'hero-section',className:'hero-section'},
  h(Hero,{vibrateElementIds:ids}),
  h('div',{id:'sticky-wrap'},
   h('section',{className:'main-banner'},
    h('div',{className:'hero-top'},
     h('p',{className:'eyebrow'},'DESIGN IN MOTION'),
     h('div',{id:'s1-headline'},h(Reveal,{as:'h1',text:t('Your business. Better online.','Tu negocio. Mejor en internet.'),animationType:'chars',stagger:.08,delay:1.2,className:'hero-title',once:true})),
     h('div',{id:'s1-cta',className:'atz-mi hero-actions','data-atz-id':'ATZ-MIC-003'},h('div',{className:'mi-actions'},cta(t('Start a Project','Inicia tu proyecto'),'#contact'),cta(t('View Work','Ver proyectos'),'#work')))),
    h('div',{className:'hero-bottom'},
     h('span',{id:'s1-scroll',className:'eyebrow'},t('↓ SCROLL TO EXPLORE','↓ EXPLORA')),
     h('span',{id:'s1-stats',className:'eyebrow desktop-only'},t('HOLD TO TRANSFORM','MANTÉN PARA TRANSFORMAR')),
     h('div',{className:'hero-caption'},h('span',{id:'s1-box',className:'eyebrow'},'CREATIVE EDITORIAL STUDIO'),h('p',{id:'s1-sub'},t('Web design and digital experiences for businesses.','Diseño web y experiencias digitales para negocios.'))))),
   h('section',{className:'home-about'},h('div',{id:'s2-text'},h('span',{className:'eyebrow'},'01 / ATREZZO'),h('h2',{className:'manifesto-title','aria-label':t('We design experiences. Not just websites.','Diseñamos experiencias. No solo sitios web.')},h(Reveal,{as:'span',text:t('We design experiences.','Diseñamos experiencias.'),animationType:'words',stagger:.05,className:'manifesto-line manifesto-line--primary',once:true}),' ',h(Reveal,{as:'span',text:t('Not just websites.','No solo sitios web.'),animationType:'words',stagger:.05,className:'manifesto-line manifesto-line--accent',once:true})),h('p',null,t('Creative direction, technology and design working as one.','Dirección creativa, tecnología y diseño trabajando como uno.'))))),
  h(Vision),h(Ready));}
 // Same original BlurTextReveal as Selected Work, with visibility-aware
 // manual trigger for horizontal / covered panels. No original Work tween changes.
 function WorkReveal({as,text,className,kind}){
  const ready=useTransitionReady(), ref=React.useRef(null), holder=React.useRef(null);
  React.useEffect(()=>{if(!ready)return;let fired=false,frame=0,observer=null;
   const check=()=>{if(fired||!holder.current)return;const r=holder.current.getBoundingClientRect();
    const visible=r.right>innerWidth*.15&&r.left<innerWidth*.85&&r.bottom>innerHeight*.1&&r.top<innerHeight*.85;
    const overlay=document.querySelector('#work-section > div:first-child');
    const exposed=kind!=='bridge'||innerWidth<768||!overlay||overlay.getBoundingClientRect().right<innerWidth*.67;
    if(visible&&exposed&&ref.current){fired=true;ref.current.play();observer?.disconnect();ScrollTrigger.removeEventListener('update',schedule);window.removeEventListener('scroll',schedule);}
   };const schedule=()=>{if(!fired){cancelAnimationFrame(frame);frame=requestAnimationFrame(check)}};
   observer=new IntersectionObserver(schedule,{threshold:[0,.25,.5]});observer.observe(holder.current);
   ScrollTrigger.addEventListener('update',schedule);window.addEventListener('scroll',schedule,{passive:true});schedule();
   return()=>{cancelAnimationFrame(frame);observer?.disconnect();ScrollTrigger.removeEventListener('update',schedule);window.removeEventListener('scroll',schedule)};
  },[ready,kind]);
  return h('div',{ref:holder,className:'atz-work-reveal-wrap'},h(Reveal,{ref,as,text,className,animationType:'chars',stagger:.045,manual:true,once:true}));
 }
 globalThis.__ATZ_WorkReveal=WorkReveal;
 const serviceMount=document.getElementById('atz-service-mount');
 const serviceCopy=JSON.parse(document.getElementById('atz-services-config').textContent);
 globalThis.__ATZ_SERVICE_COPY=serviceCopy;
 // H03 V7: mount the original field directly, never the retired kinetic text/letter engine.
 const Galaxy=e.i(999003).default;
 function ServiceMotionHost(){
  const ready=useTransitionReady(),progress=React.useRef(0),container=React.useRef(null),frame=React.useRef(null);
  const [particles,setParticles]=React.useState(false);
  const sync=()=>{const mobile=innerWidth<768,before=200+(mobile?60:150),duration=mobile?600:800,total=before+duration+200;return {before,duration,total}};
  React.useLayoutEffect(()=>{
   if(!ready)return;
   serviceMount.hidden=false;
   const node=container.current,child=frame.current,media=matchMedia('(prefers-reduced-motion: reduce)');
   const root=document.documentElement;
   let trigger=null,loaded=false,inView=false,failed=false,timeout=0;
   const s=sync();progress.current=s.before/s.total;
   const send=()=>{
    if(!loaded||!trigger||!child.contentWindow)return;
    const rect=node.getBoundingClientRect(),p=trigger.progress;
    node.dataset.h03Progress=p.toFixed(5);
    child.contentWindow.postMessage({type:'atz-h03-progress-v7',progress:p,active:!document.hidden&&!media.matches&&inView&&rect.top<innerHeight&&rect.bottom>0},location.origin);
   };
   const update=self=>{
    const s=sync();
    node.dataset.h03Start=String(self.start);node.dataset.h03End=String(self.end);
    node.dataset.h03Progress=self.progress.toFixed(5);
    progress.current=(s.before+self.progress*s.duration)/s.total;
    send();
   };
   const fallback=(reason)=>{
    if(failed)return;
    failed=true;
    clearTimeout(timeout);
    if(loaded&&child.contentWindow)child.contentWindow.postMessage({type:'atz-h03-progress-v7',progress:trigger?.progress||0,active:false},location.origin);
    loaded=false;node.removeAttribute('data-h03-ready');root.removeAttribute('data-h03-v7-ready');
    node.dataset.h03Fallback=reason;child.hidden=true;
    if(child.getAttribute('src'))child.removeAttribute('src');
    trigger?.kill(true);trigger=null;
    const s=sync();progress.current=(s.before+s.duration)/s.total;
    requestAnimationFrame(()=>ScrollTrigger.refresh());
   };
   const receive=event=>{
    if(event.origin!==location.origin||event.source!==child.contentWindow)return;
    if(event.data?.type==='atz-h03-failed-v7'){fallback('renderer');return}
    if(event.data?.type==='atz-h03-ready-v7'&&!failed){
     clearTimeout(timeout);loaded=true;node.dataset.h03Ready='true';root.dataset.h03V7Ready='true';
     send();
     requestAnimationFrame(()=>{ScrollTrigger.refresh();send()});
    }
   };
   window.addEventListener('message',receive);document.addEventListener('visibilitychange',send);
   const proximity=new IntersectionObserver(entries=>{
    if(entries[0]?.isIntersecting&&!child.getAttribute('src')&&!failed&&!media.matches){
     child.src=child.dataset.src;
     timeout=setTimeout(()=>{if(!loaded)fallback('timeout')},25000);
    }
    send();
   },{rootMargin:'150% 0px'});
   const viewport=new IntersectionObserver(entries=>{inView=entries[0]?.isIntersecting??false;send()},{threshold:0});
   // The original Galaxy stays unmounted until the commercial scenes are near.
   // Its source canvas is offscreen but retains viewport dimensions; the original mirror path draws into Express/Custom.
   const offerObserver=new IntersectionObserver(entries=>{if(entries[0]?.isIntersecting&&!media.matches){setParticles(true);offerObserver.disconnect()}},{rootMargin:'100% 0px'});
   const offers=document.getElementById('atz-offers');if(offers)offerObserver.observe(offers);
   const change=()=>{if(media.matches)fallback('reduced-motion')};
   media.addEventListener('change',change);
   if(media.matches)fallback('reduced-motion');
   else{
    trigger=ScrollTrigger.create({trigger:node,start:'top top',end:()=>'+='+sync().duration+'%',pin:true,pinSpacing:true,anticipatePin:1,invalidateOnRefresh:true,onUpdate:update,onRefresh:update,onToggle:send});
    update(trigger);proximity.observe(node);viewport.observe(node);
   }
   requestAnimationFrame(()=>ScrollTrigger.refresh());
   return()=>{
    clearTimeout(timeout);proximity.disconnect();viewport.disconnect();offerObserver.disconnect();
    window.removeEventListener('message',receive);document.removeEventListener('visibilitychange',send);media.removeEventListener('change',change);
    trigger?.kill();root.removeAttribute('data-h03-v7-ready');serviceMount.hidden=true;
   };
  },[ready]);
  return h('div',{ref:container,className:'atz-service-kinetic atz-h03-v7'},
   h('div',{className:'atz-h03-v7-particle-source','aria-hidden':'true'},particles?h(Galaxy,{scrollProgressRef:progress}):null),
   h('div',{className:'atz-h03-v7-poster','aria-hidden':'true'},
    h('div',{className:'atz-h03-v7-poster-copy'},h('span',{className:'eyebrow'},'03 / ATREZZO'),h('h2',null,serviceCopy.bridge.opening)),
    h('img',{src:'/ATREZZO-STUDIOS-AI/public/preview/v08/h03-depth-sequence/assets-v6/business-first.svg',alt:'',decoding:'async'})),
   h('div',{className:'atz-h03-v7-layer','aria-hidden':'true'},h('iframe',{ref:frame,title:'ATREZZO depth gallery',tabIndex:-1,'aria-hidden':'true','data-src':'/ATREZZO-STUDIOS-AI/public/preview/v08/h03-depth-sequence/'+(es?'embed-v7.html':'embed-v7-en.html')})));
 }
 function ServicesHost(){return createPortal(h(WorkBoundaryService,null,h(ServiceMotionHost)),serviceMount)}
 class WorkBoundaryService extends React.Component{constructor(p){super(p);this.state={failed:false}}static getDerivedStateFromError(){return {failed:true}}componentDidCatch(err){console.error('Services:',err);document.documentElement.removeAttribute('data-h03-v7-ready');serviceMount.hidden=true;requestAnimationFrame(()=>ScrollTrigger.refresh())}render(){return this.state.failed?null:this.props.children}}
 // Private loopback cannot know a visitor country from IP. Resolve by IANA time zone
 // as a preview-only approximation; future edge supplies country/market independently of language.
 const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'';
 const eur=zone.startsWith('Europe/')||['Atlantic/Canary','Atlantic/Madeira','Atlantic/Azores','Atlantic/Faroe','Atlantic/Reykjavik'].includes(zone);
 document.querySelectorAll('[data-express-price]').forEach(n=>n.textContent=serviceCopy.price[eur?'EUR':'USD']);
 const workMount=document.getElementById('atz-work-mount'), workFallback=document.getElementById('atz-work-fallback');
 const config=JSON.parse(document.getElementById('atz-work-config').textContent);
 globalThis.__ATZ_WORK_PROJECTS=config.projects;globalThis.__ATZ_WORK_COPY=config.copy;
 class WorkBoundary extends React.Component {constructor(p){super(p);this.state={failed:false}}static getDerivedStateFromError(){return {failed:true}}componentDidCatch(err){console.error('Selected Work:',err);workFallback.hidden=false;workMount.hidden=true;requestAnimationFrame(()=>ScrollTrigger.refresh())}render(){return this.state.failed?null:this.props.children}}
 // H02 GLASS V2 BEGIN — original Work geometry/tween source remains unmodified.
 function WorkHost(){
  const Work=e.i(28236).default;
  React.useEffect(()=>{
   workFallback.hidden=true;
   const scene=workMount.querySelector('#work-section');
   const ticker=e.i(89970).default.ticker;
   if(!scene){return()=>{workFallback.hidden=false}}
   const media=matchMedia('(prefers-reduced-motion: reduce)'), ns='http://www.w3.org/2000/svg';
   const intro=scene.querySelector('.atz-work-intro .title-block');
   const note=document.createElement('p');note.className='h02-intro-note';
   note.textContent=t('A selection of real projects that showcase our work.','Una selección de proyectos reales que muestran nuestro trabajo.');
   if(intro)intro.insertBefore(note,intro.lastElementChild);
   const edges=[...scene.querySelectorAll('.js-work-card-inner>div:has(>.atz-project-image)')].map((card,i)=>{
    const svg=document.createElementNS(ns,'svg');svg.setAttribute('class','h02-live-edge');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.setAttribute('preserveAspectRatio','none');
    const defs=document.createElementNS(ns,'defs');svg.append(defs);
    const geometry=document.createElementNS(ns,'rect');defs.append(geometry);
    const paths=[],gradients=[];
    // Each light is a continuous radial falloff painted directly on the same
    // rounded vector contour. No dashed segments, raster filters or hard ends.
    for(const [color,j] of [['#c595ff',0],['#94baff',1]]){
     const pair=[];
     for(const [kind,width,alpha] of [['glow',7.0,.62],['core',1.6,1]]){
      const id='h02-light-'+i+'-'+j+'-'+kind;
      const gradient=document.createElementNS(ns,'radialGradient');gradient.setAttribute('id',id);gradient.setAttribute('gradientUnits','userSpaceOnUse');
      for(const [offset,opacity] of [[0,alpha],[.18,alpha*.94],[.42,alpha*.52],[.72,alpha*.14],[1,0]]){
       const stop=document.createElementNS(ns,'stop');stop.setAttribute('offset',String(offset));stop.setAttribute('stop-color',kind==='core'&&offset<=.18?'#f7eeff':color);stop.setAttribute('stop-opacity',String(opacity));gradient.append(stop);
      }
      defs.append(gradient);pair.push({gradient,kind});
      const line=document.createElementNS(ns,'rect');line.setAttribute('class','h02-edge-'+kind);line.setAttribute('fill','none');line.setAttribute('stroke','url(#'+id+')');line.setAttribute('stroke-width',String(width));svg.append(line);paths.push(line);
     }
     gradients.push(pair);
    }
    card.append(svg);return {card,svg,paths,geometry,gradients,i,w:0,h:0,length:0};
   });
   // A stationary stage for the two narrative beats, using the existing pin.
   // Preserve the original DOM in the horizontal track for geometry and fallback.
   const field=document.createElement('div');field.className='h02-film-field';field.setAttribute('aria-hidden','true');
   for(const cls of ['h02-film-blue','h02-film-feather']){const el=document.createElement('div');el.className=cls;field.append(el);}
   const film=document.createElement('div');film.className='h02-film-copy';
   const makeFrame=(kind,tag,copy,label)=>{
    const frame=document.createElement('div');frame.className='h02-film-frame h02-film-'+kind;frame.setAttribute('aria-hidden','true');frame.inert=true;
    if(label){const eyebrow=document.createElement('span');eyebrow.className='eyebrow';eyebrow.textContent=label;frame.append(eyebrow);}
    const heading=document.createElement(tag);heading.textContent=copy;frame.append(heading);
    const link=document.createElement('a');link.className='atz-work-link';link.href='#websites';link.textContent=globalThis.__ATZ_WORK_COPY.cta+' ↗';frame.append(link);
    film.append(frame);return frame;
   };
   const endFrame=makeFrame('end','h3',globalThis.__ATZ_WORK_COPY.end);
   const nextFrame=makeFrame('next','h2',globalThis.__ATZ_WORK_COPY.bridge,'03 / ATREZZO');
   // Keep the original first and last children for the responsive layout rules.
   const originalLast=scene.lastElementChild;scene.insertBefore(field,originalLast);scene.insertBefore(film,originalLast);
   const trackLayer=scene.firstElementChild,originalEnd=scene.querySelector('.js-work-card:has(.atz-work-end-title) .js-work-card-inner'),originalBridge=scene.querySelector('.atz-work-bridge');
   const setFrame=(frame,alpha)=>{
    frame.toggleAttribute('data-visible',alpha>.001);frame.toggleAttribute('data-interactive',alpha>.55);
    frame.setAttribute('aria-hidden',String(alpha<=.55));frame.inert=alpha<=.55;
   };
   const smooth=(a,b,p)=>{const x=Math.max(0,Math.min(1,(p-a)/(b-a)));return x*x*(3-2*x)};
   const filmUpdate=(p,active)=>{
    scene.toggleAttribute('data-h02-film',active);
    if(originalEnd)originalEnd.inert=active;
    if(originalBridge)originalBridge.inert=active;
    if(!active){trackLayer.inert=false;setFrame(endFrame,0);setFrame(nextFrame,0);return;}
    const track=1-smooth(.585,.715,p),end=smooth(.655,.745,p)*(1-smooth(.815,.885,p)),next=smooth(.88,.975,p);
    scene.style.setProperty('--h02-track-alpha',track.toFixed(5));
    scene.style.setProperty('--h02-handoff',smooth(.58,1,p).toFixed(5));
    scene.style.setProperty('--h02-end-alpha',end.toFixed(5));scene.style.setProperty('--h02-next-alpha',next.toFixed(5));
    scene.style.setProperty('--h02-end-y',(12*(1-smooth(.655,.745,p))-8*smooth(.815,.885,p)).toFixed(2)+'px');
    scene.style.setProperty('--h02-next-y',(16*(1-next)).toFixed(2)+'px');
    trackLayer.inert=track<.06;
    setFrame(endFrame,end);setFrame(nextFrame,next);
   };
   let trigger=null,last=-1,mode='',visible=false;
   const position=(edge,p)=>{
    if(!edge.length)return;
    const phase=265+edge.i*118+p*1500;edge.svg.dataset.h02Phase=phase.toFixed(2);
    edge.gradients.forEach((pair,j)=>{
     const point=edge.geometry.getPointAtLength(edge.length*((phase+j*500)%1000)/1000);
     pair.forEach(({gradient})=>{gradient.setAttribute('cx',point.x.toFixed(2));gradient.setAttribute('cy',point.y.toFixed(2));});
    });
   };
   const size=edge=>{
    const w=edge.card.clientWidth,h=edge.card.clientHeight;if(!w||!h||w===edge.w&&h===edge.h)return;
    edge.w=w;edge.h=h;const rx=Math.max(0,parseFloat(getComputedStyle(edge.card).borderRadius)-2);
    edge.svg.setAttribute('viewBox','0 0 '+w+' '+h);
    [edge.geometry,...edge.paths].forEach(p=>{p.setAttribute('x','1.5');p.setAttribute('y','1.5');p.setAttribute('width',String(w-3));p.setAttribute('height',String(h-3));p.setAttribute('rx',String(rx));});
    edge.length=edge.geometry.getTotalLength();
    edge.gradients.flat().forEach(({gradient,kind})=>gradient.setAttribute('r',String(Math.min(80,Math.max(32,w*.085))*(kind==='glow'?1:.76))));
    position(edge,Math.max(0,last));
   };
   const ro=new ResizeObserver(()=>edges.forEach(size));edges.forEach(x=>{ro.observe(x.card);size(x)});
   const io=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??false},{rootMargin:'100px'});io.observe(scene);
   const clamp=v=>Math.max(0,Math.min(1,v));
   const render=(force=false)=>{
    const mobile=innerWidth<768,newMode=mobile?'mobile':'desktop';if(newMode!==mode){mode=newMode;trigger=null;last=-1;}
    if(!mobile&&!trigger)trigger=ScrollTrigger.getAll().find(x=>x.trigger===scene);
    if(trigger){const start=String(trigger.start),end=String(trigger.end);if(scene.dataset.h02Start!==start)scene.dataset.h02Start=start;if(scene.dataset.h02End!==end)scene.dataset.h02End=end;}
    if(!force&&!visible)return;
    const rect=scene.getBoundingClientRect();
    const p=media.matches?0:mobile?clamp(-rect.top/Math.max(1,rect.height-innerHeight)):clamp(trigger?.progress||0);
    if(!force&&Math.abs(p-last)<.00015)return;last=p;
    scene.dataset.h02Progress=p.toFixed(5);scene.style.setProperty('--h02-progress',p.toFixed(5));
    edges.forEach(edge=>position(edge,p));
    filmUpdate(p,!mobile&&!media.matches&&!!trigger);
   };
   const tick=()=>render();const change=()=>render(true);
   ticker.add(tick);media.addEventListener('change',change);render(true);
   return()=>{ticker.remove(tick);ro.disconnect();io.disconnect();media.removeEventListener('change',change);edges.forEach(x=>x.svg.remove());note.remove();filmUpdate(0,false);field.remove();film.remove();for(const name of ['--h02-track-alpha','--h02-handoff','--h02-end-alpha','--h02-next-alpha','--h02-end-y','--h02-next-y'])scene.style.removeProperty(name);scene.style.removeProperty('--h02-progress');delete scene.dataset.h02Progress;delete scene.dataset.h02Start;delete scene.dataset.h02End;workFallback.hidden=false};
  },[]);
  return h(Work);
 }
 // H02 GLASS V2 END
 const mount=document.getElementById('experience');
 const fallback=mount.innerHTML;
 function fail(err){console.error('ATREZZO preview:',err);document.documentElement.classList.remove('motion-active');document.documentElement.style.overflow='';document.body.style.overflow='';document.getElementById('preview-state').textContent=t('WebGL preview unavailable · accessible content retained','Vista WebGL no disponible · contenido accesible conservado');try{root?.unmount()}catch{};mount.innerHTML=fallback;document.getElementById('keyfacts-section').style.marginTop='';}
 let root;
 try{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced){document.getElementById('preview-state').textContent=t('Reduced motion','Movimiento reducido');return;}
  if(!window.WebGL2RenderingContext){document.getElementById('preview-state').textContent='WebGL 2 unavailable';return;}
  document.documentElement.classList.add('motion-active');
  root=createRoot(mount,{onUncaughtError:fail});
  root.render(h(TransitionProvider,null,h(SiteSoundProvider,null,h(ScrollProvider,null,h(React.Fragment,null,h(HeroHost),createPortal(h(WorkBoundary,null,h(WorkHost)),workMount),h(ServicesHost))))));
  const state=document.getElementById('preview-state');
  const observer=new MutationObserver(()=>{if(mount.querySelector('#atrezzo-symbol-canvas-wrap canvas')){state.textContent='WebGL · V07 ORIGINAL MOTION';observer.disconnect();requestAnimationFrame(()=>ScrollTrigger.refresh());}});
  observer.observe(mount,{childList:true,subtree:true});
  setTimeout(()=>{if(!mount.querySelector('#atrezzo-symbol-canvas-wrap canvas')){observer.disconnect();fail(new Error('WebGL canvas did not initialize'));}},12000);
 }catch(err){fail(err);}
 e.s([]);
}]);
