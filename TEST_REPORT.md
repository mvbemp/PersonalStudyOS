# Yakuniy tekshiruv hisoboti — Personal Study OS 2.0

Sana: 2026-yil 29-noyabr · Expo SDK 58 · React Native 0.88 · Hamma natijalar shu kodda, shu kuni qayta ishga tushirilgan.

## 1. Umumiy natija

| Tekshiruv | Buyruq | Natija |
|---|---|---|
| Unit va integratsiya testlari | `npm test` | ✅ **208 / 208** (13 to‘plam) |
| TypeScript (`strict: true`) | `npx tsc --noEmit` | ✅ xato yo‘q |
| ESLint (Expo + React Compiler) | `npx expo lint` | ✅ xato va ogohlantirish yo‘q |
| Expo Doctor | `npx expo-doctor` | ✅ 20 / 20 |
| iOS / Android bundle (Hermes) | `npx expo export --platform ios --platform android` | ✅ ikkalasi yig‘ildi (~5.2 MB .hbc) |
| Config plugin’lar (prebuild) | `npx expo prebuild --no-install` (vaqtinchalik nusxada) | ✅ ikonkalar, splash (dark/light), ruxsat matnlari, `UIUserInterfaceStyle: Automatic` |
| SQLite so‘rovlari | `node:sqlite` bilan aynan shu SQL | ✅ upsert (`rev`), o‘chirilganlar, o‘zgarishlar ro‘yxati |
| Brauzerda to‘liq oqimlar (dev rejim) | `npm run test:e2e` | ✅ **178 / 178**, konsolda xato yo‘q |
| Production bog‘liqliklar auditi | `npm audit --omit=dev` | ⚠️ 3 ta o‘rtacha — faqat Expo CLI ichida (`@expo/fingerprint → minimatch`, build vaqtida ishlaydi, ilovaga kirmaydi) |

## 2. Jest to‘plamlari

| To‘plam | Testlar | Nimani tekshiradi |
|---|---|---|
| `features/ai/ai.test.ts` | 36 | Streaming, to‘xtatish, Auto Mode, 404/429, qat’iy argumentlar, hujjat ichidagi «buyruq»dan himoya, tasdiq, bekor qilish, xotira, moliya ruxsati |
| `features/studyCenter/studyCenter.test.ts` | 30 | PDF qismlari (8+8+4), davom ettirish, qismni kichraytirish, ruxsatsiz yuborilmaslik, DOCX, manba tekshiruvi, test va kartochka validatsiyasi, SM-2, GPA, davomat, tayyorgarlik rejasi, AI amallari |
| `theme/contrast.test.ts` | 30 | Yorug‘ va qorong‘i rejimda matn kontrasti (WCAG ≥ 4.5) |
| `lib/markdown.test.ts` | 19 | Markdown bloklari, LaTeX → Unicode, pul summasi formula emas |
| `features/finance/finance.test.ts` | 18 | Butun so‘m hisobi, migratsiya v1→v2, davrlar, grafik, limit ogohlantirishlari, takroriy to‘lovlar, qarz, jamg‘arma, qidiruv, CSV (formula in’ektsiyasi), takrordan himoya, AI kategoriyalash va tahlil, chek |
| `features/planner/planner.test.ts` | 18 | Kalendar, bo‘sh vaqtlar, eslatmalar sinxroni |
| `lib/calculations.test.ts` | 14 | Sanalar, pul, jadval hisob-kitoblari |
| `lib/storage.test.ts` | 13 | AsyncStorage → SQLite migratsiyasi (muvaffaqiyat, xato → qaytarish, zaxirasiz → boshlanmaydi), orqaga qaytish, kechiktirilgan yozish, ZIP/shifrlash/noto‘g‘ri parol/zip-slip/nazorat summasi/eski format, API kalit zaxiraga kirmasligi |
| `lib/persistence.test.ts` | 9 | Versiyalash, buzilgan JSON’ni qutqarish, zaxira → tiklash aylanishi |
| `lib/redesign.test.ts` | 7 | Mavzu va navigatsiya yordamchilari |
| `lib/security.test.ts` | 7 | Kalit niqoblash, maxfiy ma’lumot |
| `features/planner/aiPlan.test.ts` | 6 | AI kunlik reja validatsiyasi |
| `lib/secrets.test.ts` | 1 | Repozitoriyda haqiqiy API kalit yo‘qligi |

## 3. Brauzerda to‘liq oqimlar (`scripts/e2e`, Gemini soxta javob bilan)

| Skript | Tekshiruvlar | Qamrov |
|---|---|---|
| `audit.mjs` | 48 | 39 ta ekranning hammasi xatosiz ochiladi; nomsiz tugma yo‘q; 5 ta forma bo‘sh ma’lumotni rad etadi; internet yo‘qda chat xatosi tushunarli, moliya yozuvi saqlanadi; yorug‘ rejim |
| `ai.mjs` | 44 | Streaming, Markdown, qayta yaratish, bekor qilish, zararli konspekt, to‘xtatish, suhbatlar, model tanlash, xotira |
| `oquv-markazi.mjs` | 41 | Hujjat → tahlil → konspekt → manbali savol-javob → test → kartochka → takrorlash → imtihon rejasi → akademik → AI yordamchi |
| `moliya.mjs` | 28 | v1 ma’lumot migratsiyasi, hisobotlar, limit ogohlantirishi, takror himoyasi, avto-kategoriya, jamg‘arma, qarz, takroriy to‘lov (bir marta), kalendar, CSV, AI tahlil |
| `zaxira.mjs` | 17 | ZIP va shifrlangan eksport, API kalit kirmasligi, o‘chirish → fayldan tiklash, noto‘g‘ri parol, avtomatik nusxa |

Ishga tushirish: `CI=1 npx expo start --web --port 8790` (alohida oynada), so‘ng `npm run test:e2e`. Kerak: Playwright’ning `chrome-headless-shell` (`npx playwright install chromium-headless-shell`).

## 4. Tekshiruv paytida topilgan va tuzatilgan muammolar

| Muammo | Ta’siri | Tuzatish |
|---|---|---|
| `pdf-lib` ichidagi `tslib@1` Metro’da noto‘g‘ri yuklanardi | Ilova **ochilishda yiqilardi** (telefonda ham) | `metro.config.js` — tslib ES moduliga yo‘naltirildi |
| Zustand selektori yangi massiv qaytarardi | Test yaratish va kartochkalar sahifasi cheksiz qayta chizilardi | Filtr `useMemo` ga ko‘chirildi |
| `expo-system-ui` yo‘q edi | Native build’da tizim oynalari dark/light rejimga moslashmasdi | O‘rnatildi |
| Pastki menyuda «Reja» → «Reia» | «j» harfi kesilgan | Tab balandligi va `lineHeight` |
| Limitga aynan teng xarajat | «limit 0 so‘mga oshdi» degan noto‘g‘ri xabar | `>` limit bo‘lgandagina «oshdi» |
| Ichma-ich tugmalar (qarz va fan kartochkasi) | Brauzerda HTML xatosi, ekran o‘quvchilar uchun chalkash | Sarlavha alohida tugma |
| Butun store’ni selektorsiz olish (16 ekran) | Ortiqcha renderlar | `useShallow`; chat xabarlari `memo` |
| AI avatar 778 KB | Ortiqcha xotira | 512 px, 177 KB |
| Jest kutubxonalari `dependencies` da | Audit shovqini (22 ta) | `devDependencies` ga ko‘chirildi (3 ta qoldi) |

## 5. Bu yerda tekshirib bo‘lmaydigan — haqiqiy telefonda tekshirish kerak

| Funksiya | Nega | Qanday tekshirish |
|---|---|---|
| **SQLite migratsiyasi** | Brauzer va Jest SQLite’ni ishlatmaydi (mantiq testlangan, SQL `node:sqlite` da tekshirilgan) | Eski versiyadagi ma’lumotli telefonda yangilang → Sozlamalar → «Ma’lumotlar ombori: SQLite», hamma bo‘limlar joyida |
| PDF/rasmdan matn ajratish | Fayl tizimi faqat telefonda | 10–30 betlik PDF yuklang, o‘rtada to‘xtatib davom ettiring |
| Chek rasmini o‘qish | Kamera + haqiqiy Gemini | Haqiqiy chek suratini oling |
| Fayllar bilan zaxira va boshqa telefonda tiklash | Fayl tizimi, ulashish oynasi | Zaxirani Telegram’ga saqlang → ilovani o‘chirib qayta o‘rnating → tiklang |
| Haqiqiy Gemini sifati | Testlarda soxta javob | Kalit bilan: konspekt, test, tahlil sifatini baholang |
| Ovoz chiqarib o‘qish, Face ID, eslatmalar | Qurilma xizmatlari | [docs/QURILMADA_SINASH.md](docs/QURILMADA_SINASH.md) |
| Ilovaning ochilish tezligi | Faqat qurilmada o‘lchanadi | Eski Android telefonda sovuq ochilishni kuzating (birinchi ochilishda migratsiya ham bajariladi) |
