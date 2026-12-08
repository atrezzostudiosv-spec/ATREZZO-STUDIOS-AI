/* H03 page-specific scroll composition; ATZ-MOT-002 text scrub mounted by library.js.
 * Reuses the exact shared Motion V1 lifecycle, as H06 does. No extra scroll engine.
 * Composition transforms are reversible, bounded and never hide actionable content. */
import {mountPattern} from "../v07/components/motion/runtime.js";
const root=document.getElementById("websites");
if(root){
 mountPattern(root,"ATZ-MOT-002",({node,onScroll,cleanup,clamp})=>{
  const grid=node.querySelector(".h03-grid"),atmosphere=node.querySelector(".h03-atmosphere"),strip=node.querySelector(".h03-principles");
  const cards=[...node.querySelectorAll(".h03-card")];
  const set=(el,k,v)=>el.style.setProperty(k,v.toFixed(4));
  const ease=t=>t*t*(3-2*t);
  onScroll(()=>{
   const bounds=node.getBoundingClientRect(),vh=Math.max(1,innerHeight);
   if(bounds.bottom < -vh || bounds.top > 2*vh)return;
   const scene=clamp((vh*.92-bounds.top)/Math.max(1,bounds.height+vh*.3));
   const blend=ease(clamp((scene-.12)/.74));
   set(atmosphere,"--h03-blue",1-blend);set(atmosphere,"--h03-violet",blend);set(atmosphere,"--h03-star-shift",scene);
   const y=grid.getBoundingClientRect().top;
   cards.forEach((card,i)=>{
    const top=y+card.offsetTop;
    const enter=ease(clamp((vh*.97-top)/Math.max(1,vh*.67)));
    const drift=clamp((vh*.55-top)/Math.max(1,vh*.65),-1,1);
    set(card,"--h03-enter",enter);set(card,"--h03-drift",drift);set(card,"--h03-shine",ease(clamp((vh*.98-top)/Math.max(1,vh*.92))));
    card.dataset.h03Progress=enter.toFixed(4);
   });
   const stripY=strip.getBoundingClientRect().top;
   // Use untransformed position so the transform does not feed back into progress.
   set(strip,"--h03-principles",ease(clamp((vh*.98-(bounds.top+strip.offsetTop+node.querySelector(".h03-wrap").offsetTop))/Math.max(1,vh*.45))));
   node.dataset.h03Blend=blend.toFixed(4);
  });
  cleanup(()=>{for(const card of cards){for(const k of ["--h03-enter","--h03-drift","--h03-shine"])card.style.removeProperty(k);delete card.dataset.h03Progress}for(const k of ["--h03-blue","--h03-violet","--h03-star-shift"])atmosphere.style.removeProperty(k);strip.style.removeProperty("--h03-principles");delete node.dataset.h03Blend});
 });
}
