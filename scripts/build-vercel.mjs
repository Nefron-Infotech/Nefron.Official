import {cpSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import worker from '../worker/index.js';
import {services} from '../src/content.mjs';

// Generate CDN-ready files from the same renderer used by the Worker.
// Contact, robots.txt, sitemap.xml and enquiries stay request-aware.
const out = 'public';
const origin = 'https://build.invalid';
rmSync(out, {recursive: true, force: true});
mkdirSync(out, {recursive: true});
const pages = ['/', '/about', '/services', '/technologies', '/privacy-policy', ...services.map(({slug}) => '/services/' + slug)];
async function emit(path, filename, expectedStatus = 200) {
  const response = await worker.fetch(new Request(origin + path));
  if (response.status !== expectedStatus) throw new Error(`Build failed: ${path} returned ${response.status}`);
  const target = join(out, filename);
  mkdirSync(dirname(target), {recursive: true});
  writeFileSync(target, Buffer.from(await response.arrayBuffer()));
}
for (const path of pages) {
  await emit(path, path === '/' ? 'index.html' : path.slice(1) + '.html');
}
await emit('/__not-found__', '404.html', 404);
await emit('/style.css', 'style.css');
await emit('/app.js', 'app.js');
cpSync('assets', join(out, 'assets'), {recursive: true});
console.log(`Vercel: generated ${pages.length} pages, custom 404, CSS, JavaScript and assets in public/.`);
