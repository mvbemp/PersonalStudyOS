#!/bin/sh
# TELEGRAM MINI APP'NI YANGILASH — veb versiyani yig'ib, alohida GitHub repoga (GitHub Pages) yuklaydi.
#
#   sh scripts/deploy-miniapp.sh
#
# Natija: https://mvbemp.github.io/PersonalStudyOS-MiniApp/ (bot tugmasi shu manzilni ochadi).
# app.json ga vaqtincha baseUrl qo'yiladi va yig'ishdan keyin qaytariladi.
set -eu

REPO="${MINIAPP_REPO:-mvbemp/PersonalStudyOS-MiniApp}"
BASE="/${REPO#*/}"
# Bot serveri (bot/ — Cloudflare Worker). Bo'sh bo'lsa, botdan jadval olish o'chiq bo'ladi.
URL_FILE="$(dirname "$0")/../bot/.url"
DEFAULT_BOT_API=""
[ -f "$URL_FILE" ] && DEFAULT_BOT_API="$(cat "$URL_FILE")"
export EXPO_PUBLIC_BOT_API="${BOT_API:-$DEFAULT_BOT_API}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$(mktemp -d)"
cd "$ROOT"

cp app.json "$OUT/app.json.bak"
restore() { cp "$OUT/app.json.bak" "$ROOT/app.json"; }
trap restore EXIT

echo "1/3 Veb versiyani yig'ish ($BASE, bot: ${EXPO_PUBLIC_BOT_API:-yoq})..."
node -e 'const fs=require("fs");const j=JSON.parse(fs.readFileSync("app.json","utf8"));j.expo.experiments={...j.expo.experiments,baseUrl:process.argv[1]};fs.writeFileSync("app.json",JSON.stringify(j,null,2)+"\n")' "$BASE"
rm -rf dist
npx expo export --platform web
restore

echo "2/3 Polyfill, Telegram skripti, SPA va Pages fayllari..."
node -e '
const fs=require("fs");let h=fs.readFileSync("dist/index.html","utf8");
const head=fs.readFileSync("scripts/miniapp-head.html","utf8");
if(!h.includes("telegram-web-app.js")) h=h.replace("<head>","<head>"+head);
fs.writeFileSync("dist/index.html",h);fs.writeFileSync("dist/404.html",h);'
touch dist/.nojekyll
printf '# Personal Study OS — Telegram Mini App\n\nBu repo avtomatik yig'"'"'ilgan veb versiya. Manba kod: https://github.com/mvbemp/PersonalStudyOS\nYangilash: manba repoda `sh scripts/deploy-miniapp.sh`.\n' > dist/README.md

echo "3/3 $REPO ga yuklash..."
cp -R dist "$OUT/site"
cd "$OUT/site"
git init -q -b main
git add -A
git commit -q -m "Mini App: $(cd "$ROOT" && git rev-parse --short HEAD) dan yig'ildi"
git push -q --force "https://github.com/$REPO.git" main
echo "Tayyor: https://${REPO%%/*}.github.io/${REPO#*/}/"
