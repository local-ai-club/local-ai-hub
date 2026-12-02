#!/bin/sh
# 按线上的方式在本地跑一遍：构建、拼装 standalone 产物、启动。
# 和 Dockerfile 里是同一串步骤，用来确认真正要发布的那个产物是对的。
#   npm run preview:standalone
set -eu
cd "$(dirname "$0")/.."
npm run build
rm -rf .next/standalone/public .next/standalone/.next/static
cp -R public .next/standalone/public
mkdir -p .next/standalone/.next
cp -R .next/static .next/standalone/.next/static
exec node --env-file=.env.local .next/standalone/server.js
