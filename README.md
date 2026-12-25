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
