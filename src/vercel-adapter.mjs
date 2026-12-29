import worker from '../worker/index.js';

// Convert a Vercel Web Request into the request expected by the shared Worker.
// Keep the public origin and remaining query parameters intact after rewrites.
export function forwardToWorker(request, pathname) {
  const url = new URL(request.url);
  url.pathname = pathname;
  url.searchParams.delete('__nefron_route');

  const headers = new Headers(request.headers);
  // Vercel sets this header to the client's address. Do not trust a
  // caller-supplied Cloudflare header on a Vercel deployment.
  const ip = headers.get('x-vercel-forwarded-for')?.split(',')[0].trim();
  headers.delete('cf-connecting-ip');
  if (ip) headers.set('cf-connecting-ip', ip);

  const method = request.method;
  const init = {method, headers, signal: request.signal};
  if (method !== 'GET' && method !== 'HEAD' && request.body !== null) {
    init.body = request.body;
    init.duplex = 'half';
  }
  return worker.fetch(new Request(url, init), {
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID
  });
}
