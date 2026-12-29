import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from './contact-worker.mjs';
const origin='https://atrezzostudios.com';
const valid={name:'Test User',email:'test@example.com',company:'Test Company',topic:'Website redesign',message:'Test enquiry',website_confirm:''};
const createEnv=()=>{const sent=[];const env={CONTACT_FROM:'enquiries@verified-account.workers.dev',CONTACT_EMAIL:{send:async m=>{ sent.push(m);return {messageId:'fake-id'};}},CONTACT_RATE:{limit:async()=>({success:true})},CONTACT_GLOBAL_RATE:{limit:async()=>({success:true})},ASSETS:{fetch:async()=>new Response('asset')}};return {env,sent}};
function request(payload=valid,headers={},method='POST',url=origin+'/api/contact'){
 const opts={method,headers:{origin,'content-type':'application/json','cf-connecting-ip':'192.0.2.1',...headers}};
 if(method!=='GET')opts.body=typeof payload==='string'?payload:JSON.stringify(payload);
 return new Request(url,opts);
}
test('valid JSON reaches fixed destination and reply-to; success only on binding message ID',async()=>{const {env,sent}=createEnv();const r=await worker.fetch(request(),env);assert.equal(r.status,200);assert.deepEqual(await r.json(),{ok:true});assert.equal(sent[0].to,'atrezzostudiosv@gmail.com');assert.equal(sent[0].replyTo,valid.email);assert.ok(sent[0].text.includes(valid.message));assert.equal(sent.length,1);});
for(const [name,req,status] of [
 ['wrong method',()=>request(valid,{},'GET'),405],
 ['wrong origin',()=>request(valid,{origin:'https://example.com'}),403],
 ['unapproved host',()=>request(valid,{origin:'https://example.com'},'POST','https://example.com/api/contact'),403],
 ['wrong content type',()=>request(valid,{'content-type':'text/plain'}),415],
 ['bad JSON',()=>request('{bad'),400],
 ['honeypot',()=>request({...valid,website_confirm:'bot'}),400],
 ['invalid email',()=>request({...valid,email:'foo'}),400],
 ['header injection',()=>request({...valid,email:'test@x.com\r\nBcc: other@y.com'}),400],
 ['topic outside allowlist',()=>request({...valid,topic:'fake'}),400],
 ['recipient override',()=>request({...valid,to:'other@example.com'}),400],
 ['long field',()=>request({...valid,message:'x'.repeat(4001)}),400],
 ['oversized body',()=>request('x'.repeat(16385)),413]
])test(name,async()=>{const {env,sent}=createEnv();const r=await worker.fetch(req(),env);assert.equal(r.status,status);assert.equal((await r.json()).ok,false);assert.equal(sent.length,0);});
test('unconfigured sender fails closed',async()=>{const {env,sent}=createEnv();env.CONTACT_FROM='enquiries@configure-account-subdomain.workers.dev';const r=await worker.fetch(request(),env);assert.equal(r.status,503);assert.equal(sent.length,0);});
test('IP rate limit blocks delivery',async()=>{const {env,sent}=createEnv();env.CONTACT_RATE={limit:async()=>({success:false})};const r=await worker.fetch(request(),env);assert.equal(r.status,429);assert.equal(sent.length,0);});
test('per-location cap blocks delivery',async()=>{const {env,sent}=createEnv();env.CONTACT_GLOBAL_RATE={limit:async()=>({success:false})};const r=await worker.fetch(request(),env);assert.equal(r.status,429);assert.equal(sent.length,0);});
test('binding delivery exception is not success',async()=>{const {env}=createEnv();env.CONTACT_EMAIL={send:async()=>{throw new Error('test')}};const r=await worker.fetch(request(),env);assert.equal(r.status,502);assert.equal((await r.json()).ok,false);});
test('no binding message ID is not success',async()=>{const {env}=createEnv();env.CONTACT_EMAIL={send:async()=>({})};const r=await worker.fetch(request(),env);assert.equal(r.status,502);});
test('all other paths keep asset routing',async()=>{const {env}=createEnv();const r=await worker.fetch(new Request(origin+'/preview/'),env);assert.equal(await r.text(),'asset');});
const formRequest=(params=new URLSearchParams(valid).toString())=>request(params,{'content-type':'application/x-www-form-urlencoded','sec-fetch-site':'same-origin'});
test('native browser form submits with HTML confirmation',async()=>{const {env,sent}=createEnv();const r=await worker.fetch(formRequest(),env);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/text\/html/);assert.match(await r.text(),/Your enquiry has been sent/);assert.equal(sent[0].to,'atrezzostudiosv@gmail.com');assert.equal(sent[0].replyTo,valid.email);});
test('native form error is HTML with no reflected input',async()=>{const {env,sent}=createEnv();const r=await worker.fetch(formRequest(new URLSearchParams({...valid,email:'<script>bad</script>'}).toString()),env);assert.equal(r.status,400);assert.doesNotMatch(await r.text(),/<script>bad/);assert.equal(sent.length,0);});
test('native form rejects duplicated keys',async()=>{const {env,sent}=createEnv();const r=await worker.fetch(formRequest(new URLSearchParams(valid).toString()+'&email=other%40example.com'),env);assert.equal(r.status,400);assert.equal(sent.length,0);});
test('native form retains send failure and does not show success',async()=>{const {env}=createEnv();env.CONTACT_EMAIL={send:async()=>({})};const r=await worker.fetch(formRequest(),env);assert.equal(r.status,502);assert.doesNotMatch(await r.text(),/Your enquiry has been sent/);});
test('Spanish native confirmation and errors return to Spanish landing',async()=>{
 const {env,sent}=createEnv();const headers={'content-type':'application/x-www-form-urlencoded','sec-fetch-site':'same-origin','referer':origin+'/es/'};
 const r=await worker.fetch(request(new URLSearchParams(valid).toString(),headers),env);
 assert.equal(r.status,200);const html=await r.text();assert.match(html,/<html lang="es">/);assert.match(html,/Tu consulta se ha enviado/);assert.match(html,/href="\/es\/#contact"/);assert.equal(sent[0].to,'atrezzostudiosv@gmail.com');assert.equal(sent[0].replyTo,valid.email);
 const failed=await worker.fetch(request(new URLSearchParams({...valid,email:'invalid'}).toString(),headers),env);
 assert.equal(failed.status,400);assert.match(await failed.text(),/No pudimos enviar tu consulta/);
});
