import {forwardToWorker} from '../src/vercel-adapter.mjs';

const dynamicRoutes = new Map([
  ['contact', '/contact'],
  ['robots', '/robots.txt'],
  ['sitemap', '/sitemap.xml']
]);

export default {
  fetch(request) {
    const url = new URL(request.url);
    // Vercel may expose the original or rewritten URL to the handler.
    const original = url.pathname.replace(/\/+$/, '') || '/';
    const pathname = [...dynamicRoutes.values()].includes(original)
      ? original
      : dynamicRoutes.get(url.searchParams.get('__nefron_route'));
    if (!pathname) return new Response('Not found', {status: 404});
    return forwardToWorker(request, pathname);
  }
};
