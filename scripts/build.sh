#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/assemble.mjs
node scripts/test-texture.mjs
node scripts/test-whatsapp.mjs
mkdir -p dist/server dist/.openai
cp worker/index.js dist/server/index.js
cp .openai/hosting.json dist/.openai/hosting.json

# Generate the separate Vercel static output alongside the Worker artifact.
node scripts/build-vercel.mjs
