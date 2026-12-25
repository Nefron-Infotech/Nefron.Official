# Nefron Infotech
A responsive, server-rendered marketing website with five main pages, individual service pages, and a secure enquiry API. Designed around the supplied Nefron logo.
## Source
- src/pages.mjs: page template and routing
- src/content.mjs: shared website content
- src/style.css: responsive brand design system
- src/client.js: menu, scroll reveals, enquiry submission
- worker/index.js: generated Worker entrypoint
- assets: original logo and art-directed website image
## Build
Run npm run build and npm run validate. Production is deployed as a self-contained Worker module.
## Backend
The enquiry endpoint uses Supabase, validates requests and permits only insertion using a public key with restricted table permissions. Never commit a Supabase secret key or service role key.

## Deploy on Vercel
Import this Git repository with the **Other** framework preset. The checked-in
`vercel.json` sets the build command to `npm run build` and output directory to
`public`. The build also continues to generate the original Cloudflare Worker
at `dist/server/index.js`, so both hosting targets are supported.

Vercel serves the generated pages and assets from its CDN and uses the
`api/enquiries.js` and `api/site.js` Node.js functions for enquiries, the
query-aware contact page, robots.txt and sitemap.xml. The same Supabase
configuration and request validation are reused. The existing in-process
rate limiter is best effort on serverless hosting; it is not a distributed
rate limiter.

After building, run `npm run validate`, `node scripts/test.mjs`, and
`node scripts/test-vercel.mjs` to check both targets.
