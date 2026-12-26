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
// Desktop WebKit claims support but repeated gates show the sticky track freezing.
// The unanimated original gallery remains fully accessible; no secondary scroll engine.
const webKit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|CriOS|Edg|OPR/.test(navigator.userAgent);
const supported = !webKit && CSS.supports('animation-timeline: view()') && CSS.supports('order: sibling-index()');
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
