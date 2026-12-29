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


## Telegram enquiry notifications

The contact form saves each enquiry to Supabase, then sends the submitted details
through the Telegram Bot API to the configured private team group or channel.
If Telegram fails, the enquiry is still saved; the server logs a warning without
the bot token or customer details.

1. Add the Telegram bot to the private destination. For a channel, make it an
   administrator with permission to post.
2. Set the server-only environment variables `TELEGRAM_BOT_TOKEN` and
   `TELEGRAM_CHAT_ID` in the hosting platform's production environment settings.
   Use the numeric negative chat ID (not an invite link), and store both values
   as secrets. Never put a real bot token in source, client code or a URL shared
   with others.
3. Redeploy after setting the environment variables, then submit a dummy test
   enquiry and confirm the message arrives. Until the secrets are configured,
   enquiries continue to be saved in Supabase.

The server checks the chat is a private group or channel before forwarding
details and disables link previews. Long enquiries are split into multiple
messages. The build runs notification checks with mocked integrations, so no
real messages or database records are created by tests.
