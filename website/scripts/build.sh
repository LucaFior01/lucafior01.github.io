#!/usr/bin/env bash
# Build the whole site into dist/: the front page and the maps on the shared
# code first, then every map that has a site of its own (popmap and tariffmap).
set -euo pipefail
cd "$(dirname "$0")/../.."
npm run build
for package in */site/package.json; do
  name=${package%%/*}
  (cd "$name/site" && npm ci && npm test && npm run build)
  cp -r "$name/site/dist" "dist/$name"
done
