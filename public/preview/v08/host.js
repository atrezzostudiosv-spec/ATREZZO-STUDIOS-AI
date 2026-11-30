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
 const ServiceMotion=e.i(999002).default;
 function ServiceMotionHost(){const ready=useTransitionReady(), progress=React.useRef(0),container=React.useRef(null);
  const sync=()=>{const mobile=innerWidth<768, before=200+(mobile?60:150), duration=mobile?600:800,total=before+duration+200;return {mobile,before,duration,total}};
  React.useLayoutEffect(()=>{if(!ready)return;serviceMount.hidden=false;const initial=sync();progress.current=initial.before/initial.total;
   const trigger=ScrollTrigger.create({trigger:container.current,start:'top top',end:()=>'+='+sync().duration+'%',pin:true,pinSpacing:true,anticipatePin:1,invalidateOnRefresh:true,onUpdate:self=>{const s=sync();progress.current=(s.before+self.progress*s.duration)/s.total},onRefresh:self=>{const s=sync();progress.current=(s.before+self.progress*s.duration)/s.total}});
   requestAnimationFrame(()=>ScrollTrigger.refresh());return()=>{trigger.kill();serviceMount.hidden=true};
  },[ready]);
  return h('div',{ref:container,className:'atz-service-kinetic'},h(ServiceMotion,{scrollProgressRef:progress,embedded:true}));
 }
 function ServicesHost(){return createPortal(h(WorkBoundaryService,null,h(ServiceMotionHost)),serviceMount)}
 class WorkBoundaryService extends React.Component{constructor(p){super(p);this.state={failed:false}}static getDerivedStateFromError(){return {failed:true}}componentDidCatch(err){console.error('Services:',err);serviceMount.hidden=true;requestAnimationFrame(()=>ScrollTrigger.refresh())}render(){return this.state.failed?null:this.props.children}}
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
    const paths=[];
    for(const [kind,color,width,dash] of [['glow','#ac5cff',7,'85 915'],['core','#ddbcff',2.2,'55 945'],['spark','#f9edff',2.8,'10 990'],['glow','#4d8cff',7,'80 920'],['core','#a8ccff',2.2,'50 950'],['spark','#eff9ff',2.8,'10 990']]){
     const line=document.createElementNS(ns,'rect');line.setAttribute('class','h02-edge-'+kind);line.setAttribute('fill','none');line.setAttribute('stroke',color);line.setAttribute('stroke-width',String(width));line.setAttribute('stroke-linecap','round');line.setAttribute('pathLength','1000');line.setAttribute('stroke-dasharray',dash);svg.append(line);paths.push(line);
    }
    card.append(svg);return {card,svg,paths,i,w:0,h:0};
   });
   let trigger=null,last=-1,mode='',visible=false;
   const size=edge=>{const w=edge.card.clientWidth,h=edge.card.clientHeight;if(!w||!h||w===edge.w&&h===edge.h)return;edge.w=w;edge.h=h;const rx=Math.max(0,parseFloat(getComputedStyle(edge.card).borderRadius)-2);edge.svg.setAttribute('viewBox','0 0 '+w+' '+h);edge.paths.forEach(p=>{p.setAttribute('x','2');p.setAttribute('y','2');p.setAttribute('width',String(w-4));p.setAttribute('height',String(h-4));p.setAttribute('rx',String(rx));});};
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
    edges.forEach(({paths,i})=>paths.forEach((path,j)=>{const trail=[0,12,42,0,12,42][j],offset=-(265+(j>=3?500:0)+i*118+p*1500+trail);path.setAttribute('stroke-dashoffset',offset.toFixed(2));}));
   };
   const tick=()=>render();const change=()=>render(true);
   ticker.add(tick);media.addEventListener('change',change);render(true);
   return()=>{ticker.remove(tick);ro.disconnect();io.disconnect();media.removeEventListener('change',change);edges.forEach(x=>x.svg.remove());note.remove();scene.style.removeProperty('--h02-progress');delete scene.dataset.h02Progress;delete scene.dataset.h02Start;delete scene.dataset.h02End;workFallback.hidden=false};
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
