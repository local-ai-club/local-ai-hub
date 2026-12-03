#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
npm run build
rm -rf .next/standalone/public .next/standalone/.next/static
if [ -d public ]; then
  cp -R public .next/standalone/public
fi
mkdir -p .next/standalone/.next
cp -R .next/static .next/standalone/.next/static
exec node --env-file=.env.local .next/standalone/server.js
