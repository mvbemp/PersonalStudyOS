# Telegram bot serveri (Cloudflare Workers, bepul)

Foydalanuvchi dars jadvali rasmini (yoki universitet ilovasi skrinshotini) **bot chatiga** yuboradi →
server rasmni Gemini AI bilan o'qiydi → natijani chatga yozadi → Mini App keyingi ochilganda
rasmdagi kunlar jadvalga o'zi qo'shiladi (`src/features/schedule/botSync.ts`).

## Bir martalik sozlash

```sh
cd bot
npx wrangler login                                   # Cloudflare hisobiga kirish (bepul)
npx wrangler kv namespace create PENDING             # chiqqan id ni wrangler.toml ga yozing
npx wrangler secret put BOT_TOKEN                    # @BotFather tokeni
npx wrangler secret put GEMINI_API_KEY               # aistudio.google.com/apikey
npx wrangler secret put WEBHOOK_SECRET               # ixtiyoriy uzun tasodifiy satr
npx wrangler deploy                                  # → https://studentlaros-bot.<sub>.workers.dev
```

Webhook (bir marta, WEBHOOK_SECRET bilan bir xil satr):

```sh
curl "https://api.telegram.org/bot<TOKEN>/setWebhook" \
  -d url=https://studentlaros-bot.<sub>.workers.dev/tg \
  -d secret_token=<WEBHOOK_SECRET> -d 'allowed_updates=["message"]'
```

Mini App bot serverini bilishi uchun: `BOT_API=https://studentlaros-bot.<sub>.workers.dev sh scripts/deploy-miniapp.sh`

## Xavfsizlik
- Webhook faqat Telegram'dan (`X-Telegram-Bot-Api-Secret-Token`).
- Mini App API Telegram `initData` imzosini tekshiradi — har kim faqat o'z darslarini oladi.
- Kutilayotgan darslar KV'da 14 kun saqlanadi, ilovaga qo'shilgach o'chiriladi.
- Bot tokeni yoki AI kaliti o'zgarsa: `npx wrangler secret put ...` va qayta `deploy` shart emas.
