#!/usr/bin/env bash
# Builds the app as static files and publishes them to the gh-pages branch, which GitHub Pages serves at
# https://arunnandewal-happyvibes.github.io/steward/. Run from the web/ folder after the checks pass.
set -euo pipefail
cd "$(dirname "$0")/.."
REMOTE=$(git -C .. remote get-url origin)
rm -rf .next out
# .env.local holds the local Supabase settings for development. Next would also read it during this
# production build, so set it aside; production settings come from .env.production (see docs/setup).
if [ -f .env.local ]; then
  WEB=$(pwd)
  mv .env.local .env.local.publishing
  trap 'mv "$WEB/.env.local.publishing" "$WEB/.env.local"' EXIT
fi
npm run build:pages
touch out/.nojekyll   # serve the _next folder as is
TMP=$(mktemp -d)
cp -R out/. "$TMP"
cd "$TMP"
git init -q -b gh-pages
git add -A
git commit -q -m "Publish $(git -C "$OLDPWD/.." rev-parse --short HEAD)"
git push -q --force "$REMOTE" gh-pages
rm -rf "$TMP"
echo "Published. Live in a minute or two at https://arunnandewal-happyvibes.github.io/steward/"
