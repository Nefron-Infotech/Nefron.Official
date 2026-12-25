const commonHeaders={'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','permissions-policy':'camera=(), microphone=(), geolocation=()','content-security-policy':"default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"};
const rate=new Map();
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...commonHeaders,'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const allowedServices=new Set([...services.map(x=>x.name),'Multiple services','Other']);
const clean=(v,max)=>typeof v==='string'&&v.length<=max?v.trim():null;
function checkRate(ip){
 const now=Date.now();if(rate.size>3000){for(const [k,v] of rate){if(v.reset<=now)rate.delete(k)}if(rate.size>3000)rate.clear()}
 const last=rate.get(ip);if(!last||last.reset<=now){rate.set(ip,{count:1,reset:now+600000});return true}
 last.count++;return last.count<=8;
}
async function submit(request){
 if(request.method!=='POST')return json({error:'Method not allowed.'},405);
 if(request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Invalid request origin.'},403);
 const source=request.headers.get('origin');if(source){try{if(new URL(source).host!==new URL(request.url).host&&request.headers.get('sec-fetch-site')!=='same-origin')return json({error:'Invalid request origin.'},403)}catch{return json({error:'Invalid request origin.'},403)}}
 if(!(request.headers.get('content-type')||'').includes('application/json'))return json({error:'Invalid request format.'},415);
 if(Number(request.headers.get('content-length')||0)>16000)return json({error:'Enquiry is too large.'},413);
 let data;try{const raw=await request.text();if(raw.length>16000)return json({error:'Enquiry is too large.'},413);data=JSON.parse(raw)}catch{return json({error:'Invalid enquiry.'},400)}
 if(!data||typeof data!=='object'||Array.isArray(data))return json({error:'Invalid enquiry.'},400);
 const {name,company,email,phone,service,budget,message,consent,website}=data;
 const record={name:clean(name,100),company:clean(company||'',120),email:clean(email,254),phone:clean(phone||'',35),service:clean(service,80),budget:clean(budget||'',100),message:clean(message,4000),consent:consent===true};
 if(website)return json({error:'Unable to submit this enquiry.'},400);
 if(!record.name||record.name.length<2||!record.email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)||!allowedServices.has(record.service)||!record.message||record.message.length<15||!record.consent||record.company===null||record.phone===null||record.budget===null)return json({error:'Please enter a valid name, email, service, project description and consent.'},422);
 const ip=request.headers.get('cf-connecting-ip')||'unknown';
 if(!checkRate(ip))return json({error:'Too many submissions. Please wait a few minutes and try again.'},429);
 for(const k of ['company','phone','budget'])if(!record[k])record[k]=null;
 try{const res=await fetch(BACKEND.url+'/rest/v1/enquiries',{method:'POST',headers:{apikey:BACKEND.key,'content-type':'application/json',prefer:'return=minimal'},body:JSON.stringify(record)});
  if(!res.ok){console.error('Supabase insert failed',res.status);return json({error:'We could not save your enquiry. Please try again shortly.'},502)}
  return json({ok:true},201)
 }catch(e){console.error('Enquiry backend unreachable');return json({error:'We could not reach the enquiry service. Please try again shortly.'},502)}
}
const asset=(base64,mime)=>new Response(Uint8Array.from(atob(base64), c=>c.charCodeAt(0)),{headers:{...commonHeaders,'content-type':mime,'cache-control':'public, max-age=86400'}});
const textAsset=(body,mime)=>new Response(body,{headers:{...commonHeaders,'content-type':mime,'cache-control':'public, max-age=3600'}});
export default {async fetch(request){
  const url=new URL(request.url);const path=url.pathname.replace(/\/+$/,'')||'/';
  if(path==='/api/enquiries')return submit(request);
  if(path==='/style.css')return textAsset(STYLE,'text/css; charset=utf-8');
  if(path==='/app.js')return textAsset(CLIENT,'application/javascript; charset=utf-8');
  if(path==='/assets/nefron-logo-light.png')return asset(ASSETS.logoLight,'image/png');
  if(path==='/assets/nefron-logo-dark.png')return asset(ASSETS.logoDark,'image/png');
  if(path==='/assets/nefron-mark.png')return asset(ASSETS.brandMark,'image/png');
  if(path==='/assets/logo.png')return asset(ASSETS.logo,'image/png');
  if(path==='/assets/hero.jpg')return asset(ASSETS.hero,'image/jpeg');
  if(path==='/assets/hero-cutout.webp')return asset(ASSETS.heroCutout,'image/webp');
  const serviceImage=path.match(/^\/assets\/(web-development|web-design|digital-marketing|logo-design)\.webp$/);
  if(serviceImage)return asset(ASSETS.serviceImages[serviceImage[1]],'image/webp');
  if(path==='/assets/fonts/inter-regular.woff')return asset(ASSETS.interRegular,'font/woff');
  if(path==='/assets/fonts/inter-bold.woff')return asset(ASSETS.interBold,'font/woff');
  if(path==='/assets/fonts/manrope-bold.woff')return asset(ASSETS.manropeBold,'font/woff');
  if(path==='/assets/favicon.png')return asset(ASSETS.favicon,'image/png');
  if(path==='/robots.txt')return textAsset('User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: '+url.origin+'/sitemap.xml\n','text/plain; charset=utf-8');
  if(path==='/sitemap.xml'){const routes=['/','/about','/services','/technologies','/contact','/privacy-policy',...services.map(x=>'/services/'+x.slug)];return textAsset('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.map(x=>'<url><loc>'+url.origin+x+'</loc></url>').join('')+'</urlset>','application/xml; charset=utf-8')}
  if(request.method!=='GET'&&request.method!=='HEAD')return json({error:'Method not allowed.'},405);
  const page=renderPage(path,url.searchParams);
  return new Response(request.method==='HEAD'?null:page.html,{status:page.status,headers:{...commonHeaders,'content-type':'text/html; charset=utf-8','cache-control':'no-cache'}});
}};
