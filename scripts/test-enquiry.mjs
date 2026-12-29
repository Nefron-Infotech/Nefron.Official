import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import worker from '../worker/index.js';

const details={
  name:'Demo Visitor',company:'Example & Co.',email:'demo@example.invalid',
  phone:'+00 123 456',service:'Web Development',budget:'INR 50,000',
  message:'A responsive website with design & marketing.\nInclude a contact form.',
  consent:true,website:''
};
const config={TELEGRAM_BOT_TOKEN:'123456:MOCK_TEST_TOKEN',TELEGRAM_CHAT_ID:'-1001234567890'};

const client=readFileSync(new URL('../src/client.js',import.meta.url),'utf8');
function setup({fields={...details,consent:'on'},valid=true,responseStatus=201,networkError=false}={}){
 const callbacks=new Map(),requests=[],button={disabled:false,textContent:'Send enquiry'};
 const status={textContent:'',className:'',focus(){}};
 const form={querySelector:()=>button,resetCount:0,reset(){this.resetCount++},reportValidity:()=>valid,addEventListener(name,fn){callbacks.set(name,fn)}};
 const document={querySelector:selector=>({'#contact-form':form,'#form-status':status}[selector]||null),querySelectorAll:()=>[],addEventListener(){}};
 const window={addEventListener(){}};
 const fakeFetch=async(url,options)=>{
  requests.push({url,options});
  if(networkError)throw Error('offline');
  return{status:responseStatus,ok:responseStatus>=200&&responseStatus<300,json:async()=>({error:'Please check your enquiry.'})};
 };
 class FakeFormData{get(key){return fields[key]??null}}
 runInNewContext(client,{window,document,matchMedia:()=>({matches:false,addEventListener(){}}),FormData:FakeFormData,fetch:fakeFetch});
 return {form,button,status,requests,submit:()=>callbacks.get('submit')({preventDefault(){}})};
}
const browser=setup();await browser.submit();
assert.equal(browser.requests.length,1);assert.equal(browser.requests[0].url,'/api/enquiries');assert.equal(browser.requests[0].options.method,'POST');
assert.equal(JSON.parse(browser.requests[0].options.body).consent,true);
for(const key of ['name','company','email','phone','service','budget','message'])assert.equal(JSON.parse(browser.requests[0].options.body)[key],details[key]);
assert.equal(browser.form.resetCount,1);
assert.equal(browser.status.className,'success');
assert.equal(browser.button.textContent,'Send enquiry');
for(const options of [{valid:false},{fields:{...details,consent:''}},{fields:{...details,consent:'on',website:'spam'}}]){
 const invalid=setup(options);await invalid.submit();assert.equal(invalid.requests.length,0);
}
for(const options of [{responseStatus:502},{networkError:true}]){
 const failure=setup(options);await failure.submit();assert.equal(failure.form.resetCount,0);assert.equal(failure.status.className,'error');
}
assert.ok(!client.includes('wa.me/'),'WhatsApp handoff removed');

let counter=1;
function request(data=details){
 return new Request('https://example.test/api/enquiries',{method:'POST',headers:{'content-type':'application/json','origin':'https://example.test','cf-connecting-ip':'192.0.2.'+(counter++)},body:JSON.stringify(data)});
}
async function check({data=details,env=config,databaseOk=true,chat={type:'supergroup'},telegramOk=true}={}){
 const calls=[],savedFetch=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{
  const body=JSON.parse(init.body),path=String(url);
  if(path.endsWith('/rest/v1/enquiries')){
   calls.push({kind:'db',body});
   return new Response(null,{status:databaseOk?201:503});
  }
  assert.ok(path.startsWith('https://api.telegram.org/bot'+config.TELEGRAM_BOT_TOKEN+'/'));
  assert.equal(init.method,'POST');assert.equal(body.chat_id,config.TELEGRAM_CHAT_ID);
  if(path.endsWith('/getChat')){
   assert.deepEqual(Object.keys(body),['chat_id']);
   calls.push({kind:'chat',body});
   return Response.json({ok:true,result:{id:Number(config.TELEGRAM_CHAT_ID),...chat}});
  }
  if(path.endsWith('/sendMessage')){
   calls.push({kind:'message',body});
   assert.ok(body.text.length<=4096);
   assert.equal(body.parse_mode,undefined);
   assert.equal(body.link_preview_options.is_disabled,true);
   return Response.json({ok:telegramOk,result:{}},{status:telegramOk?200:403});
  }
  throw Error('Unexpected network request');
 };
 try{
  const res=await worker.fetch(request(data),env);
  return{status:res.status,calls};
 }finally{globalThis.fetch=savedFetch}
}
let result=await check();
assert.equal(result.status,201);
assert.deepEqual(result.calls.map(x=>x.kind),['db','chat','message']);
const message=result.calls[2].body.text;
for(const key of ['name','company','email','phone','service','budget','message'])assert.ok(message.includes(details[key]),key);
assert.ok(!message.includes(config.TELEGRAM_BOT_TOKEN));
result=await check({chat:{type:'channel',username:'publicchannel'}});
assert.equal(result.status,201);assert.deepEqual(result.calls.map(x=>x.kind),['db','chat']);
result=await check({chat:{type:'supergroup',active_usernames:['publicgroup']}});
assert.equal(result.status,201);assert.deepEqual(result.calls.map(x=>x.kind),['db','chat']);
result=await check({telegramOk:false});
assert.equal(result.status,201);assert.deepEqual(result.calls.map(x=>x.kind),['db','chat','message']);
result=await check({databaseOk:false});
assert.equal(result.status,502);assert.deepEqual(result.calls.map(x=>x.kind),['db']);
result=await check({data:{...details,consent:false}});
assert.equal(result.status,422);assert.equal(result.calls.length,0);
result=await check({env:{}});
assert.equal(result.status,201);assert.deepEqual(result.calls.map(x=>x.kind),['db']);
result=await check({env:{...config,TELEGRAM_CHAT_ID:'https://t.me/+invalid'}});
assert.equal(result.status,201);assert.deepEqual(result.calls.map(x=>x.kind),['db']);
const longMessage='A'.repeat(3996)+'😀✨Z';
result=await check({data:{...details,message:longMessage}});
assert.equal(result.status,201);
const messages=result.calls.filter(x=>x.kind==='message').map(x=>x.body.text);
assert.equal(messages.length,2);
assert.ok(messages.join('').includes('😀✨Z'));
assert.ok(messages.map(x=>x.replace(/^Enquiry \(\d+\/\d+\)\n/, '')).join('').endsWith(longMessage));
console.log('Enquiry and Telegram notification checks passed: form, durable insert, private destination, full details, long messages, disabled config and failure handling.');
