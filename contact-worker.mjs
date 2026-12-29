import { handleDot } from './dot-worker.mjs';
const DESTINATION = 'atrezzostudiosv@gmail.com';
const TOPICS = new Set(['A new website','Website redesign','Online store','Something else']);
const MAX_BYTES = 16384;
const MAX_FIELDS = { name:120, email:254, company:150, topic:80, message:4000, website_confirm:512 };
const JSON_HEADERS = {'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','x-frame-options':'DENY','content-security-policy':"default-src 'none'; frame-ancestors 'none'",'referrer-policy':'no-referrer'};
function reply(status, error, nativeForm=false, language="en") {
  if(nativeForm){
    const success=status===200;
    const spanish=language==='es';
    const heading=spanish?(success?'Gracias.':'No pudimos enviar tu consulta.'):(success?'Thank you.':'We couldn’t send your enquiry.');
    const detail=spanish?(success?'Tu consulta se ha enviado. Nos pondremos en contacto contigo pronto.':'Vuelve a la web e inténtalo otra vez, o escríbenos directamente a atrezzostudiosv@gmail.com.'):(success?'Your enquiry has been sent. We’ll be in touch soon.':'Please return to the website and try again, or contact us directly at atrezzostudiosv@gmail.com.');
    const back=spanish?'/es/#contact':'/#contact';
    const backText=spanish?'Volver a la web':'Back to the website';
    // Static messages only. Never reflect form values in HTML.
    const html='<!doctype html><html lang="'+language+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>'+heading+' | ATREZZO Studios</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0d0c11;color:#fff;font:18px/1.5 system-ui,sans-serif}main{max-width:640px;padding:48px 24px}h1{font-size:clamp(36px,7vw,68px);line-height:1.04}a{color:#fff;background:#6c3cff;text-decoration:none;padding:14px 22px;display:inline-block;border-radius:99px;margin-top:12px}</style></head><body><main><p>ATREZZO STUDIOS</p><h1>'+heading+'</h1><p>'+detail+'</p><a href="'+back+'">'+backText+'</a></main></body></html>';
    return new Response(html,{status,headers:{...JSON_HEADERS,'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"}});
  }
  return new Response(JSON.stringify(status === 200 ? {ok:true} : {ok:false,error}),{status,headers:JSON_HEADERS});
}
async function cappedBody(request, nativeForm=false) {
  const size=Number(request.headers.get('content-length')||0);
  if(size > MAX_BYTES) throw new RangeError();
  if(!request.body) throw new TypeError();
  const reader=request.body.getReader(), chunks=[]; let total=0;
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done) break;
      total += value.byteLength;
      if(total > MAX_BYTES) { await reader.cancel(); throw new RangeError(); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes=new Uint8Array(total); let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  const decoded=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  if(!nativeForm)return JSON.parse(decoded);
  const fields=new URLSearchParams(decoded), data=Object.create(null);
  for(const [key,value] of fields){if(Object.hasOwn(data,key))throw new TypeError();data[key]=value;}
  return data;
}
function normalize(data){
  if(!data || typeof data !== 'object' || Array.isArray(data)) throw new TypeError();
  if(Object.keys(data).some(key=>!Object.hasOwn(MAX_FIELDS,key))) throw new TypeError();
  const result={};
  for(const [key,max] of Object.entries(MAX_FIELDS)){
    if(data[key] === undefined && (key === 'company'||key === 'website_confirm')) { result[key]='';continue; }
    if(typeof data[key]!=='string'||data[key].length>max) throw new TypeError();
    result[key]=data[key].trim();
  }
  if(result.website_confirm) throw new TypeError();
  if(!result.name || !result.message || !TOPICS.has(result.topic)) throw new TypeError();
  if(/[\x00-\x1f\x7f]/.test(result.name+result.company+result.email)
       || !/^[^\s@<>(),;:\\"\[\]]+@[^\s@<>(),;:\\"\[\]]+\.[^\s@<>(),;:\\"\[\]]+$/.test(result.email)) throw new TypeError();
  if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(result.message)) throw new TypeError();
  return result;
}
export default {
  async fetch(request,env){
    const u=new URL(request.url);
    if(u.pathname === '/api/dot') return handleDot(request,env);
    if(u.pathname !== '/api/contact') return env.ASSETS.fetch(request);
    if(request.method!=='POST') return reply(405,'Method not allowed.');
    if(request.headers.get('origin')!==u.origin || (request.headers.has('sec-fetch-site') && request.headers.get('sec-fetch-site')!=='same-origin')) return reply(403,'Request not allowed.');
    // Browser origin is checked against a fixed production allowlist; preview can be explicitly added after setup.
    if(!['https://atrezzostudios.com','https://www.atrezzostudios.com'].includes(u.origin)) return reply(403,'Request not allowed.');
    const contentType=request.headers.get('content-type')||'';
    const nativeForm=/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(contentType);
    if(!nativeForm&&!/^application\/json(?:\s*;|$)/i.test(contentType)) return reply(415,'Invalid request format.');
    let language='en';
    try{ const from=new URL(request.headers.get('referer')||'');if(from.origin===u.origin && (from.pathname==='/es'||from.pathname.startsWith('/es/')))language='es'; }catch{}
    const respond=(status,error)=>reply(status,error,nativeForm,language);
    // No missing binding or unconfigured sender may be mistaken for successful delivery.
    if(!env.CONTACT_EMAIL || !env.CONTACT_RATE || !env.CONTACT_GLOBAL_RATE ||
       typeof env.CONTACT_FROM!=='string' || !/^enquiries@[a-z0-9][a-z0-9-]*\.workers\.dev$/i.test(env.CONTACT_FROM) ||
       env.CONTACT_FROM.includes('configure-account-subdomain')) return respond(503,'Contact service unavailable. Please email us directly.');
    const ip=request.headers.get('cf-connecting-ip');
    if(!ip) return respond(403,'Request not allowed.');
    let data;
    try{data=normalize(await cappedBody(request,nativeForm));}
    catch(e){return respond(e instanceof RangeError?413:400,'Please check your enquiry and try again.');}
    try {
      // Both counters use Cloudflare infrastructure rather than process-local memory.
      // Counters are approximate per data center, not strict global counters.
      const perIp=await env.CONTACT_RATE.limit({key:'contact:'+ip});
      if(!perIp.success) return respond(429,'Too many requests. Please try again later.');
      const perLocation=await env.CONTACT_GLOBAL_RATE.limit({key:'contact'});
      if(!perLocation.success) return respond(429,'Too many requests. Please try again later.');
      const sent=await env.CONTACT_EMAIL.send({
        from:env.CONTACT_FROM,
        to:DESTINATION,
        subject:'New enquiry | ATREZZO Studios',
        text:['Name: '+data.name,'Email: '+data.email,'Company: '+(data.company||'Not provided'),'Topic: '+data.topic,'','Message:',data.message].join('\n'),
        replyTo:data.email
      });
      // Binding returns messageId on successful acceptance; no simulated success.
      if(!sent?.messageId) return respond(502,'Unable to send your enquiry. Please email us directly.');
      return respond(200);
    } catch { return respond(502,'Unable to send your enquiry. Please email us directly.'); }
  }
};
