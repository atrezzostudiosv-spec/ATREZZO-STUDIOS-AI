const DESTINATION = 'atrezzostudiosv@gmail.com';
const TOPICS = new Set(['A new website','Website redesign','Online store','Something else']);
const MAX_BYTES = 16384;
const MAX_FIELDS = { name:120, email:254, company:150, topic:80, message:4000, website_confirm:512 };
const JSON_HEADERS = {'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','x-frame-options':'DENY','content-security-policy':"default-src 'none'; frame-ancestors 'none'",'referrer-policy':'no-referrer'};
function reply(status, error) {
  return new Response(JSON.stringify(status === 200 ? {ok:true} : {ok:false,error}),{status,headers:JSON_HEADERS});
}
async function cappedJson(request) {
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
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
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
    if(u.pathname !== '/api/contact') return env.ASSETS.fetch(request);
    if(request.method!=='POST') return reply(405,'Method not allowed.');
    if(request.headers.get('origin')!==u.origin || (request.headers.has('sec-fetch-site') && request.headers.get('sec-fetch-site')!=='same-origin')) return reply(403,'Request not allowed.');
    // Browser origin is checked against a fixed production allowlist; preview can be explicitly added after setup.
    if(!['https://atrezzostudios.com','https://www.atrezzostudios.com'].includes(u.origin)) return reply(403,'Request not allowed.');
    if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||'')) return reply(415,'Invalid request format.');
    // No missing binding or unconfigured sender may be mistaken for successful delivery.
    if(!env.CONTACT_EMAIL || !env.CONTACT_RATE || !env.CONTACT_GLOBAL_RATE ||
       typeof env.CONTACT_FROM!=='string' || !/^enquiries@[a-z0-9][a-z0-9-]*\.workers\.dev$/i.test(env.CONTACT_FROM) ||
       env.CONTACT_FROM.includes('configure-account-subdomain')) return reply(503,'Contact service unavailable. Please email us directly.');
    const ip=request.headers.get('cf-connecting-ip');
    if(!ip) return reply(403,'Request not allowed.');
    let data;
    try{data=normalize(await cappedJson(request));}
    catch(e){return reply(e instanceof RangeError?413:400,'Please check your enquiry and try again.');}
    try {
      // Both counters use Cloudflare infrastructure rather than process-local memory.
      // Counters are approximate per data center, not strict global counters.
      const perIp=await env.CONTACT_RATE.limit({key:'contact:'+ip});
      if(!perIp.success) return reply(429,'Too many requests. Please try again later.');
      const perLocation=await env.CONTACT_GLOBAL_RATE.limit({key:'contact'});
      if(!perLocation.success) return reply(429,'Too many requests. Please try again later.');
      const sent=await env.CONTACT_EMAIL.send({
        from:env.CONTACT_FROM,
        to:DESTINATION,
        subject:'New enquiry | ATREZZO Studios',
        text:['Name: '+data.name,'Email: '+data.email,'Company: '+(data.company||'Not provided'),'Topic: '+data.topic,'','Message:',data.message].join('\n'),
        replyTo:data.email
      });
      // Binding returns messageId on successful acceptance; no simulated success.
      if(!sent?.messageId) return reply(502,'Unable to send your enquiry. Please email us directly.');
      return reply(200);
    } catch { return reply(502,'Unable to send your enquiry. Please email us directly.'); }
  }
};
