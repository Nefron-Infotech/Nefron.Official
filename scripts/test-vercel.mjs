import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import worker from '../worker/index.js';
import site from '../api/site.js';
import enquiries from '../api/enquiries.js';

const origin = 'https://nefron.example';
const pages = ['/', '/about', '/services', '/technologies', '/privacy-policy',
  '/services/web-development', '/services/web-design', '/services/digital-marketing', '/services/logo-design'];
const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
assert.equal(config.outputDirectory, 'public');
assert.equal(config.cleanUrls, true);
for (const path of pages) {
  const name = path === '/' ? 'index.html' : path.slice(1) + '.html';
  const html = readFileSync('public/' + name, 'utf8');
  assert.equal(html, await (await worker.fetch(new Request(origin + path))).text(), path);
}
assert.match(readFileSync('public/404.html','utf8'), /Nefron Infotech/);
for (const asset of ['style.css','app.js','assets/nefron-logo-light.png','assets/nefron-logo-dark.png','assets/hero-cutout.webp','assets/fonts/manrope-bold.woff']) {
  assert(statSync('public/' + asset).size > 0, asset);
}
for (const url of ['/contact?service=Logo%20Creation','/api/site?__nefron_route=contact&service=Logo%20Creation']) {
  const res = await site.fetch(new Request(origin + url));
  assert.equal(res.status, 200);
  assert.match(await res.text(), /<option selected>Logo Creation<\/option>/);
}
for (const [route, contains] of [['robots','Sitemap: ' + origin + '/sitemap.xml'],['sitemap','<loc>' + origin + '/about</loc>']]) {
  const res = await site.fetch(new Request(origin + '/api/site?__nefron_route=' + route));
  assert.equal(res.status, 200);
  assert((await res.text()).includes(contains));
}
assert.equal((await site.fetch(new Request(origin + '/api/site?__nefron_route=unknown'))).status, 404);
assert.equal((await enquiries.fetch(new Request(origin+'/api/enquiries'))).status, 405);
const makeRequest = (data, extra = {}) => new Request(origin+'/api/enquiries', {
  method:'POST',headers:{'content-type':'application/json',origin,'sec-fetch-site':'same-origin','x-vercel-forwarded-for':'192.0.2.12',...extra},body:JSON.stringify(data)
});
assert.equal((await enquiries.fetch(makeRequest({}))).status, 422);
assert.equal((await enquiries.fetch(makeRequest({}, {origin:'https://cross-site.example','sec-fetch-site':'cross-site'}))).status, 403);
const valid={name:'Test Visitor',email:'test@example.invalid',service:'Web Development',message:'Automated enquiry integration test only.',consent:true};
const savedFetch=globalThis.fetch;
const previousTelegramEnv={
  TELEGRAM_BOT_TOKEN:process.env.TELEGRAM_BOT_TOKEN,
  TELEGRAM_CHAT_ID:process.env.TELEGRAM_CHAT_ID
};
delete process.env.TELEGRAM_BOT_TOKEN;
delete process.env.TELEGRAM_CHAT_ID;

let calls=0;
globalThis.fetch=async (url,init)=>{
  assert(String(url).endsWith('/rest/v1/enquiries'));
  assert.equal(init.method,'POST');
  assert.equal(JSON.parse(init.body).name,valid.name);
  calls++;
  return new Response(null,{status:201});
};
try {
  for(let i=0;i<8;i++) assert.equal((await enquiries.fetch(makeRequest(valid))).status, 201);
  assert.equal((await enquiries.fetch(makeRequest(valid,{'cf-connecting-ip':'192.0.2.99'}))).status, 429);
  assert.equal((await enquiries.fetch(makeRequest(valid,{'x-vercel-forwarded-for':'192.0.2.13'}))).status, 201);
  assert.equal(calls, 9);
} finally { globalThis.fetch=savedFetch; }
// Verify the Vercel adapter passes server-only env values to the shared worker.
const sent=[];
process.env.TELEGRAM_BOT_TOKEN='123456:MOCK_ADAPTER_TOKEN';
process.env.TELEGRAM_CHAT_ID='-1001234567890';
globalThis.fetch=async (url,init)=>{
  if(String(url).endsWith('/rest/v1/enquiries')){sent.push('db');return new Response(null,{status:201})}
  const body=JSON.parse(init.body);
  assert.equal(body.chat_id,'-1001234567890');
  assert.ok(String(url).startsWith('https://api.telegram.org/bot123456:MOCK_ADAPTER_TOKEN/'));
  if(String(url).endsWith('/getChat')){sent.push('chat');return Response.json({ok:true,result:{id:-1001234567890,type:'channel'}})}
  if(String(url).endsWith('/sendMessage')){sent.push('message');assert.ok(body.text.includes(valid.email));return Response.json({ok:true,result:{}})}
  throw Error('Unexpected network request');
};
try {
  assert.equal((await enquiries.fetch(makeRequest(valid,{'x-vercel-forwarded-for':'192.0.2.14'}))).status,201);
  assert.deepEqual(sent,['db','chat','message']);
} finally {
  globalThis.fetch=savedFetch;
  for(const [key,value] of Object.entries(previousTelegramEnv)){
    if(value===undefined)delete process.env[key];else process.env[key]=value;
  }
}
console.log('Vercel checks passed: 9 static pages, 404, assets, dynamic contact, sitemap, robots, enquiry validation, mocked insert, and per-IP throttling.');
