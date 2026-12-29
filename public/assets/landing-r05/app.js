(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const items = [...document.querySelectorAll('.reveal')];
  let observer = null;
  let frame = 0;
  let renderedDot = null;
  let previousFrame = 0;
  let pointer = null;
  const finePointer = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const orb = document.querySelector('.hero-orb-mover');
  const travelling = document.querySelector('.journey-orb');
  const hero = document.querySelector('.hero');
  const header = document.querySelector('.site-header');
  const footer = document.querySelector('#footer');
  const destination = document.querySelector('.footer__aperture');
  const scenes = [...document.querySelectorAll('#approach, #work, #offer, #contact')];
  const clamp = (x, a=0, b=1) => Math.min(b, Math.max(a, x));
  const smooth = x => { x=clamp(x); return x*x*(3-2*x); };
  const lerp = (a,b,t) => a+(b-a)*t;
  function updateOrb(now=performance.now()) {
    frame = 0;
    if (reduced.matches || !travelling) {
      renderedDot = null;
      previousFrame = 0;
      pointer = null;
      for(const dot of [travelling,destination]){
        dot?.style.removeProperty('--dot-face-x');
        dot?.style.removeProperty('--dot-face-y');
      }
      root.classList.remove('journey-active','journey-docked');
      return;
    }
    const w=document.documentElement.clientWidth, h=window.innerHeight;
    const top=header.getBoundingClientRect().bottom;
    const heroBox=hero.getBoundingClientRect(), begin=orb.getBoundingClientRect();
    const mobile=w<=570;
    // The safe side gutter is a continuous route between section entrances.
    const gutter = Math.max(12,(w-document.querySelector('.hero-stage').offsetWidth)/2);
    const edgeX=w-gutter/2;
    const edgeSize=clamp(gutter-10,12,42);
    const centreY=top+(h-top)*.52;
    const scroll=window.scrollY;
    let x=edgeX, y=centreY + Math.sin(scroll / Math.max(200,h*.45))*(h-top)*.075, size=edgeSize;
    // At each section's clear upper margin the sphere arcs in, grows, then returns
    // to the safe track. Its entire journey is driven reversibly by scroll.
    for(const scene of scenes){
      const b=scene.getBoundingClientRect();
      const p=parseFloat(getComputedStyle(scene).paddingTop)||0;
      const ay=b.top+p*.43;
      const desired=clamp(p*.49,edgeSize,mobile?35:56);
      const margin=Math.max(desired/2+6,10);
      if(ay<top+margin || ay>h-margin) continue;
      const weight=smooth((ay-top-margin)/Math.max(30,p*.7))*smooth((h-margin-ay)/Math.max(70,h*.22));
      if(weight<=0) continue;
      x=lerp(x,w-Math.max(gutter+desired*.58,w*.085),weight);
      y=lerp(y,ay,weight);
      size=lerp(size,desired,weight);
    }
    // Preserve the approved hero composition before moving to the side.
    const depart=smooth(clamp(-heroBox.top/Math.max(180,heroBox.height*.70)));
    if(depart<1){
      x=lerp(begin.left+begin.width/2,x,depart);
      y=lerp(begin.top+begin.height/2,y,depart);
      size=lerp(begin.width,size,depart);
    }
    // At the last scene, connect the travelling sphere to the original Bye
    // aperture, leaving the footer's existing animation and typography intact.
    const fb=footer.getBoundingClientRect(), db=destination.getBoundingClientRect();
    const targetX=db.left+db.width/2, targetY=db.top+db.height/2;
    const footerEnter=smooth((h-fb.top)/Math.max(150,h*.58));
    const visibleTarget=smooth((h+db.height*.25-targetY)/Math.max(120,h*.42));
    const arrival=clamp(footerEnter*visibleTarget);
    if(arrival>0){
      x=lerp(x,targetX,arrival);
      y=lerp(y,targetY,arrival);
      size=lerp(size,db.width,arrival);
    }
    // A damped visual position follows the scroll-derived geometry instead of
    // jumping directly to every scroll event. Snap the exact endpoints once
    // settled, so the hero and footer retain their original alignment.
    const dt=previousFrame?clamp(now-previousFrame,8,140):16;
    previousFrame=now;
    const target={x,y,size};
    const last=renderedDot;
    const alreadyDocked=root.classList.contains('journey-docked') && arrival>=.995;
    if(!last || alreadyDocked) renderedDot={...target};
    else {
      const distance=Math.hypot(x-last.x,y-last.y,size-last.size);
      const blend=1-Math.exp(-dt/(distance>180?44:86));
      renderedDot={
        x:lerp(last.x,x,blend), y:lerp(last.y,y,blend),
        size:lerp(last.size,size,blend)
      };
      if(distance<.55) renderedDot={...target};
    }
    const current=renderedDot;
    const remaining=Math.hypot(x-current.x,y-current.y,size-current.size);
    const docked=arrival>=.995 && (alreadyDocked || remaining<1.6);
    root.classList.add('journey-active');
    root.classList.toggle('journey-docked',docked);
    travelling.style.width=current.size+'px';
    travelling.style.height=current.size+'px';
    travelling.style.transform='translate3d('+(current.x-current.size/2)+'px,'+(current.y-current.size/2)+'px,0)';

    // Both eyes look towards the actual pointer, limited to a natural area of
    // the face. Touch and keyboard retain the gentle, original resting gaze.
    const home=1-smooth(clamp(depart/.55));
    let lookX=lerp(49,27,Math.max(home,arrival)), lookY=47;
    if(pointer && finePointer.matches){
      const vx=pointer.x-current.x, vy=pointer.y-current.y;
      const length=Math.hypot(vx,vy);
      const reach=Math.tanh(length/Math.max(28,current.size*.6));
      if(length>0){
        lookX=50+25*vx/length*reach;
        lookY=48+19*vy/length*reach;
      }
    }
    travelling.style.setProperty('--dot-face-x',lookX.toFixed(2)+'%');
    travelling.style.setProperty('--dot-face-y',lookY.toFixed(2)+'%');
    destination.style.setProperty('--dot-face-x',lookX.toFixed(2)+'%');
    destination.style.setProperty('--dot-face-y',lookY.toFixed(2)+'%');
    if(remaining>=.55)queueOrb();
    else previousFrame=0;
  }
  function queueOrb() { if (!frame) frame = requestAnimationFrame(updateOrb); }
  function setup() {
    if (observer) observer.disconnect();
    if (reduced.matches || !('IntersectionObserver' in window)) {
      root.classList.remove('motion-ready');
      items.forEach(el=>el.classList.add('in-view'));
      updateOrb(); return;
    }
    root.classList.add('motion-ready');
    observer = new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){
          entry.target.classList.add('in-view');
          observer.unobserve(entry.target);
        }
      });
    },{threshold:.07});
    items.forEach(el=>observer.observe(el));
    updateOrb();
  }
  setup();
  window.addEventListener('scroll',queueOrb,{passive:true});
  window.addEventListener('resize',()=>{renderedDot=null;queueOrb();},{passive:true});
  window.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse' || !finePointer.matches || reduced.matches)return;
    pointer={x:event.clientX,y:event.clientY};
    queueOrb();
  },{passive:true});
  function restGaze(){pointer=null;queueOrb();}
  document.addEventListener('pointerleave',restGaze,{passive:true});
  window.addEventListener('blur',restGaze);
  if(finePointer.addEventListener)finePointer.addEventListener('change',restGaze);
  if (reduced.addEventListener) reduced.addEventListener('change',setup);

  const local=(en,es)=>root.lang.toLowerCase().startsWith('es')?es:en;
  const form=document.querySelector('#project-form');
  const status=form.querySelector('.contact__status');
  const submit=form.querySelector('button[type="submit"]');
  function report(message,state){
    status.textContent=message;
    status.dataset.state=state;
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    if(location.protocol==='file:'){
      report(local('The direct contact service runs on the published website. For now, please use our email link.','El servicio de contacto funciona en la web publicada. Por ahora, utiliza nuestro enlace de correo.'),'error');
      return;
    }
    submit.disabled=true;
    report(local('Sending your enquiry…','Enviando tu consulta…'),'pending');
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),15000);
    try{
      const data=Object.fromEntries(new FormData(form));
      const response=await fetch('/api/contact',{
        method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify(data),signal:controller.signal,credentials:'same-origin'
      });
      const result=await response.json();
      if(!response.ok||result.ok!==true)throw new Error('send failed');
      form.reset();
      report(local('Thank you. Your enquiry has been sent. We’ll be in touch soon.','Gracias. Tu consulta se ha enviado. Nos pondremos en contacto contigo pronto.'),'success');
    }catch(error){
      report(local('We couldn’t send your enquiry. Please try again or email us directly.','No pudimos enviar tu consulta. Inténtalo otra vez o escríbenos directamente.'),'error');
    }finally{
      clearTimeout(timer);
      submit.disabled=false;
    }
  });
})();
