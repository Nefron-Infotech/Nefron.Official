import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const client=readFileSync(new URL('../src/client.js',import.meta.url),'utf8');
const details={
  name:'Demo Visitor',company:'Example & Co.',email:'demo@example.invalid',
  phone:'+00 123 456',service:'Web Development',budget:'INR 50,000',
  message:'A responsive website with design & marketing.\nInclude a contact form.',
  consent:'on',website:''
};
function setup({fields=details,valid=true,responseStatus=201,networkError=false}={}){
  const listeners=new Map(),requests=[],navigations=[];
  const button={disabled:false,textContent:'Continue to WhatsApp'};
  const status={textContent:'',className:'',focus(){}};
  const link={hidden:true,href:null,removeAttribute(key){this[key]=null}};
  const form={
    dataset:{whatsappNumber:'917907937153'},
    querySelector:()=>button,
    resetCount:0,
    reset(){this.resetCount++},
    reportValidity:()=>valid,
    addEventListener(name,fn){listeners.set(name,fn)}
  };
  const document={
    querySelector(selector){return {'#contact-form':form,'#form-status':status,'#whatsapp-continue':link}[selector]||null},
    querySelectorAll:()=>[],
    addEventListener(){}
  };
  const window={addEventListener(){},location:{assign:url=>navigations.push(url)}};
  const fakeFetch=async(url,options)=>{
    requests.push({url,options});
    if(networkError)throw Error('offline');
    return{status:responseStatus,ok:responseStatus>=200&&responseStatus<300,json:async()=>({error:'Please check your enquiry.'})};
  };
  class FakeFormData{get(key){return fields[key]??null}}
  runInNewContext(client,{window,document,matchMedia:()=>({matches:false,addEventListener(){}}),FormData:FakeFormData,fetch:fakeFetch});
  return {form,button,status,link,requests,navigations,submit:()=>listeners.get('submit')({preventDefault(){}})};
}
const success=setup();
await success.submit();
assert.equal(success.requests.length,1);
assert.equal(success.requests[0].url,'/api/enquiries');
assert.equal(success.requests[0].options.method,'POST');
const payload=JSON.parse(success.requests[0].options.body);
assert.equal(payload.consent,true);
for(const field of ['name','company','email','phone','service','budget','message'])assert.equal(payload[field],details[field]);
assert.equal(success.navigations.length,1);
const whatsapp=new URL(success.navigations[0]);
assert.equal(whatsapp.origin,'https://wa.me');
assert.equal(whatsapp.pathname,'/917907937153');
const text=whatsapp.searchParams.get('text');
for(const field of ['name','company','email','phone','service','budget','message'])assert.ok(text.includes(details[field]),field);
assert.equal(success.link.href,success.navigations[0]);
assert.equal(success.link.hidden,false);
assert.ok(success.status.textContent.includes('tap Send'));
assert.equal(success.form.resetCount,1);
assert.equal(success.button.disabled,false);
assert.equal(success.button.textContent,'Continue to WhatsApp');
for(const options of [{responseStatus:502},{networkError:true}]){
  const fallback=setup(options);await fallback.submit();
  assert.equal(fallback.navigations.length,0);assert.equal(fallback.form.resetCount,0);
  assert.equal(fallback.link.hidden,false);assert.equal(new URL(fallback.link.href).pathname,'/917907937153');
  assert.match(fallback.status.textContent,/could not confirm/);
}
for(const options of [{valid:false},{fields:{...details,website:'spam'}},{fields:{...details,consent:''}},{fields:{...details,name:' '}}]){
  const invalid=setup(options);await invalid.submit();
  assert.equal(invalid.requests.length,0);assert.equal(invalid.navigations.length,0);assert.equal(invalid.link.hidden,true);
}
const rejected=setup({responseStatus:422});await rejected.submit();
assert.equal(rejected.link.hidden,true);assert.equal(rejected.navigations.length,0);
const optional=setup({fields:{...details,company:'',phone:'',budget:''}});await optional.submit();
const optionalText=new URL(optional.link.href).searchParams.get('text');
assert.ok(!optionalText.includes('Company:')&&!optionalText.includes('Phone:')&&!optionalText.includes('Estimated budget:'));
console.log('WhatsApp enquiry checks passed: all fields, recipient, encoding, consent, validation, database save, and fallback.');
