import {readFileSync,writeFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const b64=p=>readFileSync(p).toString('base64');
const content=read('src/content.mjs').replaceAll('export const ','const ');
const pages=read('src/pages.mjs').replace(/^import[^\n]*\n/,'').replace('export function renderPage','function renderPage');
const backend=JSON.parse(read('src/backend-config.json'));
const assets={logo:b64('assets/logo.png'),logoLight:b64('assets/nefron-logo-light.png'),logoDark:b64('assets/nefron-logo-dark.png'),brandMark:b64('assets/nefron-mark.png'),hero:b64('assets/hero.jpg'),heroCutout:b64('assets/hero-cutout.webp'),serviceImages:Object.fromEntries(['web-development','web-design','digital-marketing','logo-design'].map(slug=>[slug,b64('assets/'+slug+'.webp')])),favicon:b64('assets/favicon.png'),interRegular:b64('assets/fonts/inter-regular.woff'),interBold:b64('assets/fonts/inter-bold.woff'),manropeBold:b64('assets/fonts/manrope-bold.woff')};
const result=[content,pages,'const STYLE='+JSON.stringify(read('src/style.css'))+';','const CLIENT='+JSON.stringify(read('src/client.js'))+';','const ASSETS='+JSON.stringify(assets)+';','const BACKEND='+JSON.stringify(backend)+';',read('src/worker.mjs')].join('\n');
writeFileSync('worker/index.js',result);
