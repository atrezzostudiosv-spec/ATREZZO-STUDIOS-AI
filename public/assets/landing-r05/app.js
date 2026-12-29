(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const items = [...document.querySelectorAll('.reveal')];
  let observer = null;
  let frame = 0;
  let previousDot = null;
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
  function updateOrb() {
    frame = 0;
    if (reduced.matches || !travelling) {
      previousDot = null;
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
    const edgeSize=clamp(gutter-10,12,48);
    const centreY=top+(h-top)*.52;
    const scroll=window.scrollY;
    let x=edgeX, y=centreY + Math.sin(scroll / Math.max(200,h*.45))*(h-top)*.16, size=edgeSize;
    // At each section's clear upper margin the sphere arcs in, grows, then returns
    // to the safe track. Its entire journey is driven reversibly by scroll.
    for(const scene of scenes){
      const b=scene.getBoundingClientRect();
      const p=parseFloat(getComputedStyle(scene).paddingTop)||0;
      const ay=b.top+p*.43;
      const desired=clamp(p*.62,edgeSize,mobile?47:72);
      const margin=Math.max(desired/2+6,10);
      if(ay<top+margin || ay>h-margin) continue;
      const weight=smooth((ay-top-margin)/Math.max(30,p*.7))*smooth((h-margin-ay)/Math.max(70,h*.22));
      if(weight<=0) continue;
      x=lerp(x,w-Math.max(gutter+desired*.67,w*.12),weight);
      y=lerp(y,ay,weight);
      size=lerp(size,desired,weight);
    }
    // Preserve the approved hero composition before moving to the side.
    const depart=smooth(clamp(-heroBox.top/Math.max(180,heroBox.height*.62)));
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
    const docked=arrival>=.995;
    root.classList.add('journey-active');
    root.classList.toggle('journey-docked',docked);
    travelling.style.width=size+'px';
    travelling.style.height=size+'px';
    travelling.style.transform='translate3d('+(x-size/2)+'px,'+(y-size/2)+'px,0)';
    // Eyes lead in the direction of travel, then gently settle towards the copy.
    // The face stays on the surface; neither pointer nor scroll targets change.
    const dx=previousDot?x-previousDot.x:0;
    const dy=previousDot?y-previousDot.y:0;
    const strength=clamp(Math.hypot(dx,dy)/24);
    const lookX=lerp(49,clamp(50+dx*1.1,28,72),strength);
    const lookY=lerp(47,clamp(49+dy*.8,32,63),strength);
    const settle=1-smooth(clamp(depart/.55));
    travelling.style.setProperty('--dot-face-x',lerp(lerp(lookX,27,settle),27,arrival)+'%');
    travelling.style.setProperty('--dot-face-y',lerp(lookY,47,Math.max(settle,arrival))+'%');
    previousDot={x,y};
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
  window.addEventListener('resize',queueOrb,{passive:true});
  if (reduced.addEventListener) reduced.addEventListener('change',setup);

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
      report('The direct contact service runs on the published website. For now, please use our email link.','error');
      return;
    }
    submit.disabled=true;
    report('Sending your enquiry…','pending');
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
      report('Thank you. Your enquiry has been sent. We’ll be in touch soon.','success');
    }catch(error){
      report('We couldn’t send your enquiry. Please try again or email us directly.','error');
    }finally{
      clearTimeout(timer);
      submit.disabled=false;
    }
  });
})();
