# Personal Study OS 2.0

Talabaning shaxsiy AI o‘quv tizimi — **React Native + Expo (SDK 58) + TypeScript + Expo Router**.
Butun interfeys o‘zbek tilida (lotin yozuvi), ma’lumotlar faqat telefonda (offline-first), AI — Google Gemini (bepul tarif, foydalanuvchining o‘z kaliti bilan).

## Imkoniyatlar

| Bo‘lim | Nima qiladi |
|---|---|
| **Bosh sahifa** | Kunlik progress, eng yaqin imtihon, bugungi darslar va vazifalar, takrorlanadigan kartochkalar |
| **Reja (Smart Planner)** | Dars jadvali, vazifalar va imtihonlar, kalendar (kun/hafta/oy), AI kunlik reja, Pomodoro, mahalliy eslatmalar |
| **AI yordamchi 2.0** | Streaming javob, Markdown/formula/jadval, suhbatlar tarixi, ovoz chiqarib o‘qish, rasm tahlili, model tanlash (Auto Mode), AI xotirasi (ruxsat bilan), ilovani boshqaruvchi agent (tasdiq va «Bekor qilish» bilan) |
| **AI O‘quv markazi** | PDF/DOCX/TXT/rasmdan matn, tushuntirish, konspekt, atamalar, manbali savol-javob; AI test (5–30 savol, 3 daraja); kartochkalar va takrorlash tizimi (SM-2); imtihonga tayyorgarlik (diagnostika, zaif mavzular, shaxsiy reja); baholar, GPA, davomat |
| **Smart Finance 2.0** | Kun/hafta/oy/yil hisobotlari, interaktiv grafiklar, byudjet va limitlar, jamg‘arma, qarzlar, takrorlanuvchi to‘lovlar, moliyaviy kalendar, qidiruv, CSV eksport, AI tahlil va chek o‘qish |
| **Xavfsizlik** | Face ID / barmoq izi qulfi, API kalit SecureStore’da, AI’ga yuborishdan oldin ruxsat, hujjat ichidagi «buyruq»lardan himoya, shifrlangan zaxira |

## Tezkor boshlash

```bash
npm install                      # bog‘liqliklar
npx expo start --go              # dev server → telefonda Expo Go bilan QR-kodni skanerlang
npx expo start --web             # brauzerda (sinov uchun)
```

AI uchun: **Profil → Profil va AI kaliti** → [aistudio.google.com/apikey](https://aistudio.google.com/apikey) dan olingan bepul Gemini kalitini kiriting. Kalit faqat telefonning himoyalangan omborida saqlanadi.

## Buyruqlar

```bash
npm test                 # Jest: 208 ta unit/integratsiya testi
npm run typecheck        # TypeScript (strict)
npm run lint             # ESLint (Expo + React Compiler qoidalari)
npx expo-doctor          # loyiha sozlamalari tekshiruvi
npm run test:e2e         # brauzerda to‘liq oqim sinovlari (avval: CI=1 npx expo start --web --port 8790)
npx expo export --platform ios --platform android   # native bundle yig‘ilishini tekshirish
```

Haqiqiy telefonda sinash va EAS build — [docs/QURILMADA_SINASH.md](docs/QURILMADA_SINASH.md).

## Hujjatlar

- [MASTER_ROADMAP.md](MASTER_ROADMAP.md) — 3.0 yo‘l xaritasi va bosqichlar
- [FEATURE_STATUS.md](FEATURE_STATUS.md) — 15 modul bo‘yicha funksiyalar holati
- [ARCHITECTURE.md](ARCHITECTURE.md) — tuzilma, ma’lumotlar oqimi, saqlash, AI, xavfsizlik, Supabase rejasi, 3.0 arxitekturasi
- [SECURITY.md](SECURITY.md) — xavfsizlik va maxfiylik
- [TEST_PLAN.md](TEST_PLAN.md) — test rejasi va qabul qilish mezonlari
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — ranglar, komponentlar, holatlar, navigatsiya
- [CHANGELOG.md](CHANGELOG.md) — versiyalar tarixi
- [TEST_REPORT.md](TEST_REPORT.md) — yakuniy tekshiruv natijalari
- [docs/QURILMADA_SINASH.md](docs/QURILMADA_SINASH.md) — telefonda sinash, development/production build
- [docs/ILOVA_HAQIDA_PROMPT.md](docs/ILOVA_HAQIDA_PROMPT.md) — ilova haqida qisqa tavsif (prompt ko‘rinishida)

## Maxfiylik

- Login va server yo‘q. Barcha ma’lumot telefonda (SQLite); brauzer versiyasi faqat sinov uchun.
- AI’ga faqat siz so‘ragan narsa yuboriladi; hujjatlar va moliyaviy ma’lumot — **alohida ruxsat** bilan.
- Gemini bepul tarifida Google yuborilgan matndan xizmatni yaxshilash uchun foydalanishi mumkin — maxfiy ma’lumot yubormang.
- Pullik API yoki backend foydalanuvchining ruxsatisiz yoqilmaydi; ilova ommaviy nashr qilinmagan.

## Litsenziya

[MIT](LICENSE): kodni erkin ishlatish, o‘zgartirish va tarqatish mumkin, mualliflik haqidagi yozuv saqlanadi.
