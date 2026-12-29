(()=>{
 const root=document.documentElement;
 const chat=document.querySelector('#dot-chat'),launcher=document.querySelector('#dot-launch'),panel=document.querySelector('#dot-panel');
 const historyBox=document.querySelector('#dot-chat-history'),body=document.querySelector('#dot-chat-body'),suggestions=document.querySelector('#dot-suggestions');
 const form=document.querySelector('#dot-chat-form'),input=document.querySelector('#dot-chat-input'),submit=document.querySelector('#dot-send'),status=document.querySelector('#dot-chat-status');
 if(!chat||!launcher||!panel||!historyBox||!form||!input||!submit||!status)return;
 const copy={
  en:{launch:'Ask Dot',title:'ATREZZO AI assistant',close:'Close chat',greeting:'Hi, I’m Dot! What are you looking to build for your business?',quick:['A new website','Improve my website','An online store'],notice:'AI chat processed through Cloudflare. Please don’t enter personal, financial or sensitive information.',placeholder:'Ask about your website…',label:'Your message',send:'Send',quote:'Contact us / Get a quote',thinking:'Dot is thinking…',private:'Please leave contact details for the quote form, not the chat.',limit:'Dot is busy right now. Please use the quote form or try again later.',error:'Dot is unavailable right now. You can still request a quote below.',context:'Project notes from Dot chat:',conversation:'Conversation'},
  es:{launch:'Habla con Dot',title:'Asistente IA de ATREZZO',close:'Cerrar chat',greeting:'¡Hola! Soy Dot. ¿Qué te gustaría crear para tu negocio?',quick:['Una web nueva','Mejorar mi website','Una tienda online'],notice:'Chat con IA procesado por Cloudflare. No compartas datos personales, financieros ni sensibles.',placeholder:'Pregunta sobre tu website…',label:'Tu mensaje',send:'Enviar',quote:'Contactar / Solicitar presupuesto',thinking:'Dot está pensando…',private:'Deja tus datos de contacto en el formulario de presupuesto, no en el chat.',limit:'Dot está ocupado. Usa el formulario o inténtalo más tarde.',error:'Dot no está disponible en este momento. Puedes solicitar un presupuesto abajo.',context:'Notas del proyecto desde el chat con Dot:',conversation:'Conversación'}
 };
 let language=(document.documentElement.lang||'en').toLowerCase().startsWith('es')?'es':'en',turns=[],notes=[],pending=false,hasStarted=false;
 const t=()=>copy[language];
 function setText(id,val){document.getElementById(id).textContent=val;}
 function bubble(role,text){const div=document.createElement('div');div.className='dot-bubble '+role;div.textContent=text;historyBox.appendChild(div);body.scrollTop=body.scrollHeight;return div;}
 function updateLanguage(){
  setText('dot-launch-label',t().launch);setText('dot-panel-subtitle',t().title);setText('dot-chat-notice',t().notice);setText('dot-chat-label',t().label);setText('dot-send',t().send);setText('dot-quote',t().quote);
  document.getElementById('dot-close').setAttribute('aria-label',t().close);historyBox.setAttribute('aria-label',t().conversation);input.placeholder=t().placeholder;
  for(const button of chat.querySelectorAll('[data-dot-lang]'))button.setAttribute('aria-pressed',String(button.dataset.dotLang===language));
  if(!hasStarted){historyBox.replaceChildren();bubble('assistant',t().greeting);suggestions.replaceChildren();for(const quick of t().quick){const b=document.createElement('button');b.type='button';b.textContent=quick;b.addEventListener('click',()=>send(quick));suggestions.appendChild(b);}}
  if(pending)status.textContent='';
 }
 const avatar=panel.querySelector('.dot-chat-avatar');
 const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
 let ghost=null,flight=null,flightVersion=0;
 function visibleDotRect(){
  const moving=root.classList.contains('journey-active');
  const selector=moving?(root.classList.contains('journey-docked')?'#footer .footer__img.atz-dot':'.journey-orb__surface'):'.hero-orb';
  const b=document.querySelector(selector)?.getBoundingClientRect();
  if(b&&b.width>1&&b.right>0&&b.left<innerWidth&&b.bottom>0&&b.top<innerHeight)return b;
  const foot=document.querySelector('#footer .footer__img.atz-dot')?.getBoundingClientRect();
  if(foot&&foot.width>1&&foot.bottom>0&&foot.top<innerHeight&&foot.right>0&&foot.left<innerWidth)return foot;
  return launcher.querySelector('.dot-launch-light').getBoundingClientRect();
 }
 function stopFlight(){
  flightVersion++;const rect=ghost?.getBoundingClientRect();flight?.cancel();ghost?.remove();flight=null;ghost=null;
  chat.classList.remove('dot-in-flight');return rect;
 }
 function fly(from,to,onDone){
  if(motionPreference.matches||!from||!to||from.width<1||to.width<1||!Element.prototype.animate){onDone();return;}
  const token=++flightVersion;
  ghost=document.createElement('div');ghost.className='sphere atz-dot dot-chat-fly';ghost.setAttribute('aria-hidden','true');
  const face=avatar.querySelector('.dot-face').cloneNode(true);ghost.append(face);
  Object.assign(ghost.style,{left:to.left+'px',top:to.top+'px',width:to.width+'px',height:to.height+'px'});
  document.body.append(ghost);
  const x=from.left+from.width/2-(to.left+to.width/2),y=from.top+from.height/2-(to.top+to.height/2);
  flight=ghost.animate([{transform:'translate3d('+x+'px,'+y+'px,0) scale('+(from.width/to.width)+')'},{transform:'translate3d(0,0,0) scale(1)'}],{duration:540,easing:'cubic-bezier(.22,.74,.22,1)',fill:'forwards'});
  flight.finished.then(()=>{if(token!==flightVersion)return;ghost?.remove();ghost=null;flight=null;onDone();}).catch(()=>{});
 }
 function open(){
  if(!panel.hidden)return;
  const from=stopFlight()||visibleDotRect();
  panel.hidden=false;chat.classList.add('is-open');launcher.setAttribute('aria-expanded','true');
  root.classList.add('dot-chat-open');
  const to=avatar.getBoundingClientRect();chat.classList.add('dot-in-flight');
  fly(from,to,()=>chat.classList.remove('dot-in-flight'));
  if(matchMedia('(pointer:coarse)').matches)document.getElementById('dot-close').focus({preventScroll:true});else input.focus({preventScroll:true});
 }
 function close(restore=true){
  if(panel.hidden)return;
  const from=stopFlight()||avatar.getBoundingClientRect();
  panel.hidden=true;chat.classList.remove('is-open');launcher.setAttribute('aria-expanded','false');
  if(restore){
   launcher.focus({preventScroll:true});
   const to=visibleDotRect();
   fly(from,to,()=>root.classList.remove('dot-chat-open'));
  }else root.classList.remove('dot-chat-open');
 }
 const answers={
  en:{
   contact:'Of course. Use the “Contact us / Get a quote” button below to tell us about your project. We’ll review your request and get back to you by email.',
   price:'Our year-end promotion starts at $300 USD total for a professional business website of up to 5 pages. The first design proposal is ready in 24 hours once we’ve agreed on the project and are ready to start. Larger websites, online stores and custom projects are quoted separately. Request your quote below.',
   time:'The first design proposal is ready in 24 hours once we’ve agreed on the project and are ready to start. The final website is reviewed with you before launch. Tell us about your project below.',
   store:'We design and improve online stores, including Shopify. E-commerce is quoted separately depending on what you need. Use the contact button below and tell us about your products.',
   redesign:'We can refresh your current website, improving its appearance, mobile experience and clarity. Share your website and what you want to improve in the form below.',
   newsite:'We design professional, mobile-friendly websites, from simple business sites to larger custom projects and online stores. Our year-end promotion starts at $300 USD total for a website of up to 5 pages. Larger websites and custom projects are quoted separately. Tell us about your project below.',
   services:'We design new websites, redesign existing websites and develop online stores, from straightforward business sites to larger custom projects. Tell us what your business needs; we’ll help you choose the right starting point.',
   thanks:'You’re welcome! If you’d like to discuss your website with our team, use the contact button below.',
   fallback:'Thanks for telling us about your project. Our team can help you with the details and a tailored quote. Use the contact button below; your project notes can be carried to the form.'
  },
  es:{
   contact:'Claro. Pulsa «Contactar / Solicitar presupuesto» abajo y cuéntanos qué necesitas. Revisaremos tu solicitud y te responderemos por correo.',
   price:'Nuestra promoción de fin de año parte de $300 USD en total por una web profesional de hasta 5 páginas. La primera propuesta de diseño estará lista en 24 horas una vez acordado el proyecto y listos para empezar. Las webs de mayor alcance, tiendas online y proyectos a medida se cotizan aparte. Solicita tu presupuesto abajo.',
   time:'La primera propuesta de diseño estará lista en 24 horas una vez acordado el proyecto y listos para empezar. Revisamos la web final contigo antes de publicarla. Cuéntanos tu proyecto abajo.',
   store:'Diseñamos y mejoramos tiendas online, también en Shopify. El comercio electrónico se cotiza aparte según lo que necesites. Pulsa el botón de contacto y cuéntanos sobre tus productos.',
   redesign:'Podemos renovar tu web actual, mejorar su aspecto, la experiencia móvil y la claridad. Comparte en el formulario tu web y qué te gustaría mejorar.',
   newsite:'Diseñamos webs profesionales adaptadas al móvil, desde sitios sencillos hasta proyectos a medida y tiendas online. Nuestra promoción de fin de año parte de $300 USD en total por una web de hasta 5 páginas. Los proyectos de mayor alcance se cotizan aparte. Cuéntanos sobre tu proyecto en el formulario de contacto.',
   services:'Diseñamos nuevas webs, renovamos webs existentes y desarrollamos tiendas online, desde sitios sencillos hasta proyectos de mayor alcance y a medida. Cuéntanos qué necesita tu negocio y te ayudaremos a encontrar el punto de partida adecuado.',
   thanks:'¡Con mucho gusto! Si quieres hablar sobre tu web con nuestro equipo, utiliza el botón de contacto abajo.',
   fallback:'Gracias por contarnos sobre tu proyecto. Nuestro equipo puede ayudarte con los detalles y un presupuesto personalizado. Pulsa el botón de contacto: puedes llevar tus notas al formulario.'
  }
 };
 function localAnswer(text,lang){
  const q=text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  let kind;
  if(/\b(how long|cuanto tard\w*|cuanto demor\w*|cuanto tiempo|how soon)\b/.test(q))kind='time';
  else if(/\b(price|prices|cost|costs|pricing|budget|presupuesto|precio|precios|cuanto|cuesta|coste|costo|oferta|offer|300|quote|cotiz\w*)\b/.test(q))kind='price';
  else if(/\b(contact\w*|hablar|correo|email|telephone|phone|telefono|whatsapp|llamar|reach|call|message|mensaje|representative|persona|humano|human)\b/.test(q))kind='contact';
  else if(/\b(24h|24|time|when|delivery|deliver|plazo|entrega|tarda|tiempo|cuando|horas|hours)\b/.test(q))kind='time';
  else if(/\b(shopify|store|ecommerce|e-commerce|tienda|ventas|products|productos|shop)\b/.test(q))kind='store';
  else if(/\b(improve|redesign|refresh|modernize|update|mejor\w*|redisen\w*|renov\w*|actualiz\w*|antigua|old)\b/.test(q))kind='redesign';
  else if(/\b(new|nueva|nuevo|crear|create|build|start|necesito|quiero|website|pagina|web)\b/.test(q))kind='newsite';
  else if(/\b(thank\w*|gracias|agradezco|merci)\b/.test(q))kind='thanks';
  else if(/\b(services|servicios|help|ayuda|what|que|hola|hello|hi|buenas)\b/.test(q))kind='services';
  return kind?answers[lang][kind]:null;
 }
 function keepNote(text){
  if(!notes.includes(text))notes.push(text);
  // Retain recent project details for the quote without overfilling the form.
  notes=notes.slice(-12);
 }
 async function send(text){
  text=text.trim();if(pending||!text||text.length>500)return;
  // Do not carry private contact or payment details into the model context.
  if(/(?:[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|(?:\+?\d[\s().-]*){8,})/i.test(text)){
   bubble('assistant',t().private);input.value='';status.textContent='';return;
  }
  hasStarted=true;suggestions.replaceChildren();input.value='';status.textContent='';
  const lang=language;keepNote(text);bubble('user',text);
  const messages=[...turns,{role:'user',content:text}].slice(-7);
  while(messages.length>1&&messages.reduce((n,m)=>n+m.content.length,0)>3300)messages.splice(0,2);
  const known=localAnswer(text,lang);
  // The essential commercial information and contact action never depend on the AI endpoint.
  if(known){
   bubble('assistant',known);turns=[...messages,{role:'assistant',content:known}].slice(-6);return;
  }
  // An immediate visible, useful reply remains even if the optional AI is offline or slow.
  const fallback=answers[lang].fallback;
  const assistantBubble=bubble('assistant',fallback);
  turns=[...messages,{role:'assistant',content:fallback}].slice(-6);
  pending=true;submit.disabled=true;
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),4000);
  try{
   const response=await fetch('/api/dot',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},credentials:'same-origin',body:JSON.stringify({messages,language:lang,website_confirm:document.querySelector('#dot-chat-trap').value}),signal:controller.signal});
   const result=await response.json();
   if(!response.ok||result.ok!==true||typeof result.reply!=='string'||!result.reply.trim())return;
   assistantBubble.textContent=result.reply;
   turns=[...messages,{role:'assistant',content:result.reply}].slice(-6);
  }catch(e){/* Keep the visible useful fallback, original message, and contact CTA. */}
  finally{clearTimeout(timeout);pending=false;submit.disabled=false;body.scrollTop=body.scrollHeight;}
 }
 launcher.addEventListener('click',open);
 document.querySelector('#dot-close').addEventListener('click',()=>close());
 for(const el of document.querySelectorAll('.journey-orb,.hero-orb,#footer .footer__img.atz-dot'))el.addEventListener('click',open);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)close();});
 for(const b of chat.querySelectorAll('[data-dot-lang]'))b.addEventListener('click',()=>{language=b.dataset.dotLang;updateLanguage();});
 form.addEventListener('submit',e=>{e.preventDefault();send(input.value);});
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(input.value);}});
 document.querySelector('#dot-quote').addEventListener('click',()=>{
  const project=document.querySelector('#project-form');
  const message=project?.querySelector('[name="message"]');
  const handoffNotes=[...notes];
  if(input.value.trim()&&!handoffNotes.includes(input.value.trim()))handoffNotes.push(input.value.trim());
  // Populate only an empty draft. The visitor edits and explicitly submits.
  if(message&&!message.value.trim()&&handoffNotes.length)message.value=(t().context+'\n'+handoffNotes.map(n=>'• '+n).join('\n')).slice(0,2500);
  close(false);document.querySelector('#contact')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  project?.querySelector('[name="name"]')?.focus({preventScroll:true});
 });
 updateLanguage();chat.hidden=false;root.classList.add('dot-chat-enabled');
})();
