import assert from 'node:assert/strict';
import worker from '../worker/index.js';
const origin='https://example.test';
const paths=['/','/about','/services','/technologies','/contact','/privacy-policy','/services/web-development','/services/web-design','/services/digital-marketing','/services/logo-design'];
for(const path of paths){const res=await worker.fetch(new Request(origin+path));assert.equal(res.status,200,path);const page=await res.text();assert(page.includes('<title>'));assert(page.includes('Nefron Infotech'));assert(page.includes('/style.css'));assert(page.includes('/app.js'));assert(page.includes('viewport'));assert(page.includes('main-nav'));assert(page.includes('id="main-content"'));assert(page.includes('/assets/nefron-logo-light.png?v=4'));assert(page.includes('/assets/nefron-logo-dark.png?v=4'));assert(page.includes('/assets/nefron-mark.png'));assert(page.includes('/style.css?v=12'));assert(page.includes('/app.js?v=8'));assert(page.includes('texture-surface texture-dark'));for(const link of ['mailto:contact.nikhilst@gmail.com','mailto:contact.rinshasm@gmail.com','tel:+917907937153'])assert(page.includes('href="'+link+'"'),path+' '+link)}
assert.equal((await worker.fetch(new Request(origin+'/missing'))).status,404);
assert((await(await worker.fetch(new Request(origin+'/about'))).text()).includes('Nefron Infotech brings technology, design and digital strategy together.'));
const homepage=await(await worker.fetch(new Request(origin+'/'))).text();
for(const path of ['/','/services']){const html=await(await worker.fetch(new Request(origin+path))).text();assert(html.includes('id="our-process"'));assert.equal((html.match(/class="workflow-stage reveal"/g)||[]).length,4);assert(!html.includes('Typical outputs'));for(const title of ['Discovery','Design','Development','Delivery'])assert(html.includes('<h3>'+title+'</h3>'));assert(html.includes('Complete final checks and prepare for launch or handover.'));}
assert(homepage.includes('/assets/hero-cutout.webp'));for(const slug of ['web-development','web-design','digital-marketing','logo-design']){assert(homepage.includes('/assets/'+slug+'.webp'));const page=await(await worker.fetch(new Request(origin+'/services/'+slug))).text();assert(page.includes('/assets/'+slug+'.webp'))}const selected=await(await worker.fetch(new Request(origin+'/contact?service=Logo%20Creation'))).text();assert(selected.includes('<option selected>Logo Creation</option>'));assert(selected.includes('Contact us directly'));assert.equal((selected.match(/href="tel:\+917907937153"/g)||[]).length,2);
for(const asset of ['/assets/nefron-logo-light.png','/assets/nefron-logo-dark.png','/assets/nefron-mark.png','/assets/logo.png','/assets/hero.jpg','/assets/hero-cutout.webp','/assets/web-development.webp','/assets/web-design.webp','/assets/digital-marketing.webp','/assets/logo-design.webp','/assets/favicon.png','/assets/fonts/inter-regular.woff','/assets/fonts/inter-bold.woff','/assets/fonts/manrope-bold.woff','/style.css','/app.js','/robots.txt','/sitemap.xml']){const res=await worker.fetch(new Request(origin+asset));assert.equal(res.status,200,asset);assert((await res.arrayBuffer()).byteLength>0,asset)}
const headers={'content-type':'application/json','origin':origin,'sec-fetch-site':'same-origin'};
const post=data=>worker.fetch(new Request(origin+'/api/enquiries',{method:'POST',headers,body:JSON.stringify(data)}));
assert.equal((await post({})).status,422);
const valid={name:'QA Test',email:'qa@example.invalid',service:'Web Development',message:'Automated test enquiry. No action required.',consent:true,website:''};
let inserted=false;const originalFetch=globalThis.fetch;
globalThis.fetch=async (url,init)=>{assert(url.endsWith('/rest/v1/enquiries'));assert.equal(init.method,'POST');assert.equal(init.headers.prefer,'return=minimal');assert.equal(JSON.parse(init.body).name,valid.name);inserted=true;return new Response(null,{status:201})};
try{assert.equal((await post(valid)).status,201);assert(inserted);assert.equal((await post({...valid,website:'spam'})).status,400);assert.equal((await post({...valid,consent:false})).status,422)}finally{globalThis.fetch=originalFetch}
console.log('All 10 page routes, assets, 404, service preselection, validation and mocked Supabase insert passed.');


for (const [variant, width, height] of [['light',900,224],['dark',900,207]]) {
  const res=await worker.fetch(new Request(origin+'/assets/nefron-logo-'+variant+'.png?v=4'));
  assert.equal(res.status,200);
  const data=new DataView(await res.arrayBuffer());
  assert.equal(data.getUint32(16),width);
  assert.equal(data.getUint32(20),height);
  assert.equal(data.getUint8(25),6,'Logo must retain an RGBA alpha channel');
}

const whatsappContact=await(await worker.fetch(new Request(origin+"/contact"))).text();
assert(whatsappContact.includes('data-whatsapp-number="917907937153"'));
assert(whatsappContact.includes("Continue to WhatsApp"));
assert(whatsappContact.includes("https://wa.me/917907937153"));
assert(whatsappContact.includes('id="whatsapp-continue"'));
const privacyPage=await(await worker.fetch(new Request(origin+"/privacy-policy"))).text();
assert(privacyPage.includes("WhatsApp enquiries"));
