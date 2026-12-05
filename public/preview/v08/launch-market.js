/* H03 — market-specific fixed prices, not currency conversion.
   Static preview: USD when country is unavailable; manual choice persists across languages.
   Production country detection will be supplied by the edge, never inferred from language/timezone. */
(()=>{
 const config=document.getElementById('atz-services-config');
 const select=document.querySelector('[data-market-select]');
 if(!config||!select)return;
 const prices=JSON.parse(config.textContent).price;
 const valid=v=>v==='USD'||v==='EUR';
 const key='atz-express-market';
 let saved;
 try{saved=sessionStorage.getItem(key)}catch{}
 const supplied=document.documentElement.dataset.expressMarket;
 let market=valid(saved)?saved:valid(supplied)?supplied:'USD';
 const render=()=>{
  select.value=market;
  document.querySelectorAll('[data-express-price]').forEach(el=>{el.textContent=prices[market]});
 };
 render();select.closest('label').hidden=false;
 select.addEventListener('change',()=>{
  if(!valid(select.value))return;
  market=select.value;
  try{sessionStorage.setItem(key,market)}catch{}
  render();
 });
})();
