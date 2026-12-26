/*
MIT License

Copyright (c) 2026 8B (https://8b.com)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Source: https://github.com/8bsite/design-studio-website-template/tree/9ab7c430bccbbc3db721a62497d13d2de91d4320
Selected work only, adapted for ATREZZO. No demo assets or claims.
*/
(() => {
"use strict";
const root = document.documentElement;
const live = matchMedia('(min-width:768px) and (min-height:650px) and (prefers-reduced-motion: no-preference)');
const supported = CSS.supports('animation-timeline: view()') && CSS.supports('order: sibling-index()');
const ready = fn => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn, { once: true }) : fn();
const guard = (name, fn) => { try { fn(); } catch (error) { console.error(`[8b] ${name} failed`, error); } };
const measures = new Set();
let queued = false;
const measure = fn => { measures.add(fn); guard('measure', fn); };
const remeasure = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; measures.forEach(fn => guard('measure', fn)); }); };
const box = element => {
if (!(element instanceof HTMLElement)) { const r = element.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; }
let x = 0, y = 0, node = element;
while (node) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent; }
return { x, y, w: element.offsetWidth, h: element.offsetHeight };
};

ready(() => {
const section = document.querySelector('#work[data-8b-section="work"]');
if (!section || !supported || typeof ResizeObserver === 'undefined') return;
const track=section.querySelector('.work__track');
const sync=()=>{
 section.toggleAttribute('data-onda-ready', live.matches);
 remeasure();
};
sync();
live.addEventListener('change',sync);
new ResizeObserver(remeasure).observe(document.body);
new ResizeObserver(remeasure).observe(track);
document.fonts.ready.then(remeasure);
addEventListener('load',remeasure);
guard('box', () => {
const boxes = [section, ...section.querySelectorAll('[data-8b-box]')];
measure(() => {
const writes = [], bases = new Map();
for (const element of boxes) {
const section = element.closest('[data-8b-section]');
if (!bases.has(section)) bases.set(section, box(section));
const own = box(element), base = bases.get(section);
const values = { x: own.x - base.x, y: own.y - base.y, px: own.x, py: own.y, w: own.w, h: own.h, cw: element.clientWidth, ch: element.clientHeight, sw: element.scrollWidth, sh: element.scrollHeight };
for (const token of element.getAttribute('data-8b-box').trim().split(/\s+/)) {
const [name, where] = token.split('@');
const target = where === 'section' ? section : where === 'html' ? root : element;
for (const [key, value] of Object.entries(values)) {
const rounded = Math.round(value * 100) / 100;
writes.push([target, `--${name}-${key}`, rounded + 'px'], [target, `--${name}-${key}-n`, rounded]);
}
}
}
for (const [target, name, value] of writes) target.style.setProperty(name, value);
});
});


// 8B timeline interoperability: no wheel listener, no extra scroll engine.
// The source's work-run and work-bend ranges are measured in the section's native scroll geometry.
// Retain native CSS when it progresses; activate a scalar-only fallback if the actual timeline stalls.
const cards=[...track.querySelectorAll('.case')];
const stage=section.querySelector('.work__stage');
const clamp01=n=>Math.min(1,Math.max(0,n));
// WebKit reports usable timelines but the deployed host can stop their physical motion.
// Use the original equations directly in that engine, scoped to this visible section.
const explicitWebKit=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|CriOS|Edg|OPR/.test(navigator.userAgent);
let frame=0, mismatch=0;
const updateProgress=()=>{
 frame=0;
 if(!section.hasAttribute('data-onda-ready') || !live.matches){
  section.removeAttribute('data-onda-sync');
  track.style.removeProperty('--work-p'); track.style.removeProperty('transform');
  section.querySelector('.work__window').style.removeProperty('transform');
  cards.forEach(card=>{card.style.removeProperty('--work-q');card.style.removeProperty('transform');card.querySelector('.case__img').style.removeProperty('transform')}); mismatch=0; return;
 }
 const r=section.getBoundingClientRect();
 const run=Math.max(0,section.offsetHeight-innerHeight);
 if(run<1 || r.top>innerHeight || r.bottom<-innerHeight) return;
 const p=clamp01(-r.top/run);
 const q=clamp01((-r.top-run)/(innerHeight*.7))**2;
 // A browser can report the animated custom property correctly while its compositor
 // leaves the physical track frozen. Verify actual geometry, not only the property.
 const stageLeft=stage.getBoundingClientRect().left+(parseFloat(getComputedStyle(stage).paddingLeft)||0);
 const native=(stageLeft-track.getBoundingClientRect().left)/run;
 if(explicitWebKit) section.setAttribute('data-onda-sync','');
 if(!section.hasAttribute('data-onda-sync')){
  const drift=Number.isFinite(native)?Math.abs(native-p):1;
  if(p>.07 && p<.93 && drift>.12){
   mismatch++;
   if(mismatch<3){frame=requestAnimationFrame(updateProgress);return;}
   section.setAttribute('data-onda-sync','');
  } else { mismatch=0; return; }
 }
 track.style.setProperty('--work-p',String(p));
 track.style.transform='translate3d('+(-p*run)+'px,0,0)';
 const windowNode=section.querySelector('.work__window');
 windowNode.style.transform='translate3d('+(-.20*innerWidth*q)+'px,0,0)';
 cards.forEach((card,index)=>{
  card.style.setProperty('--work-q',String(q));
  const style=getComputedStyle(card);
  const x=parseFloat(style.getPropertyValue('--work-case-x'))||0;
  const w=parseFloat(style.getPropertyValue('--work-case-w'))||card.offsetWidth;
  const radius=.95*innerWidth, off=x+w/2-run-innerWidth/2, a=off/radius;
  const dx=q*(radius*Math.sin(a)-off),dy=q*radius*(1-Math.cos(a));
  card.style.transform='translate3d('+dx+'px,'+dy+'px,0) rotate('+(q*a)+'rad)';
  const shift=index===0||index===cards.length-1?-2+4*p:-5+10*p;
  card.querySelector('.case__img').style.transform='translate3d('+shift+'%,0,0)';
 });
 section.style.setProperty('--onda-exit',String(q));
 section.style.setProperty('--onda-img-shift',(-5+10*p)+'%');
 section.style.setProperty('--onda-img-branded',(-2+4*p)+'%');
 const enter=clamp01((innerHeight-r.top)/(.85*innerHeight));
 const ease=1-(1-enter)**2;
 section.style.setProperty('--onda-plate-inset',(3.2*(1-ease))+'%');
 section.style.setProperty('--onda-plate-radius',(44*(1-ease))+'px');
};
const scheduleProgress=()=>{if(!frame)frame=requestAnimationFrame(updateProgress)};
addEventListener('scroll',scheduleProgress,{passive:true,capture:true});
// Observe physical scroll during the visible section even if another host
// scroll listener prevents delivery of its scroll event to this component.
if(explicitWebKit && 'IntersectionObserver' in window){
 let visible=false,watch=0,lastY=NaN;
 const watchScroll=()=>{watch=0;if(!visible||!live.matches)return;
  if(scrollY!==lastY){lastY=scrollY;scheduleProgress()}
  watch=requestAnimationFrame(watchScroll);
 };
 const visibility=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;lastY=NaN;
  if(visible&&!watch)watch=requestAnimationFrame(watchScroll);
  if(!visible&&watch){cancelAnimationFrame(watch);watch=0}
 });
 visibility.observe(section);
 live.addEventListener('change',()=>{lastY=NaN;if(visible&&!watch&&live.matches)watch=requestAnimationFrame(watchScroll)});
}
live.addEventListener('change',scheduleProgress);
new ResizeObserver(scheduleProgress).observe(stage);
scheduleProgress();

// Adaptation: a focused card is brought to its corresponding native scroll position.
// The original demo has no clickable project cards; this provides a keyboard path without wheel interception.
section.addEventListener('focusin',event=>{
 const card=event.target.closest('.case');
 if(!card || !live.matches || !section.hasAttribute('data-onda-ready')) return;
 const rect=card.getBoundingClientRect();
 if(rect.left>=0 && rect.right<=innerWidth+1 && rect.top>=0 && rect.bottom<=innerHeight+1) return;
 const stage=section.querySelector('.work__stage');
 const gutter=parseFloat(getComputedStyle(stage).paddingLeft)||0;
 const run=Math.max(0,track.offsetWidth-section.clientWidth+2*gutter);
 const target=Math.min(run,Math.max(0,card.offsetLeft-track.offsetLeft-(section.clientWidth-card.offsetWidth)/2+gutter));
 const top=section.getBoundingClientRect().top+scrollY;
 scrollTo({top:top+target,behavior:'instant'});
});
});
})();
