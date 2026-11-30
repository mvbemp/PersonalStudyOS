# Test rejasi — Personal Study OS 3.0

Oldingi natijalar [TEST_REPORT.md](TEST_REPORT.md) da (2.0: 208 Jest, 178 e2e).

## 1. Har bosqichda majburiy tekshiruvlar

```bash
npm test                         # Jest: unit va integratsiya testlari (hammasi o'tishi shart)
npx tsc --noEmit                 # TypeScript strict
npx expo lint                    # ESLint
npx expo-doctor                  # loyiha sozlamalari
CI=1 npx expo start --web --port 8790   # alohida oynada
npm run test:e2e                 # brauzerda to'liq oqim testlari (Gemini javoblari soxta)
npx expo export --platform ios --platform android   # native bundle yig'iladi
```

**Qoida:**
- Eski testlar o‘chirilmaydi, bitta ham yiqilmasligi kerak.
- Yangi sof funksiyalar uchun avval Jest testi yoziladi.
- Har ekran e2e audit ro‘yxatiga qo‘shiladi: ekran ochilishi va nomsiz tugma yo‘qligi tekshiriladi.

## 2. Test turlari

| Tur | Vosita | Nimani tekshiradi |
|---|---|---|
| Unit | Jest | Sof mantiq: hisob-kitob, validatsiya, qidiruv, rejalashtirish |
| Integratsiya | Jest + store'lar | Store, persist va migratsiya; agent → amal → store |
| AI amal chaqiruvi | Jest, soxta provayder | Argument sxemasi, ruxsat darajasi, tasdiq, takror, Undo, prompt injection |
| UI / oqim | `scripts/e2e/*.mjs` (headless Chrome) | Ekranlar, formalar, to‘liq foydalanuvchi oqimlari, konsolda xato yo‘qligi |
| Migratsiya | Jest + e2e (eski formatdagi ma’lumot bilan) | Har store'ning `vN → vN+1` o‘tishi, ma’lumot yo‘qolmasligi |
| Zaxira va tiklash | Jest + e2e | Yangi bo‘limlar zaxiraga kiradi, eski zaxira yangi versiyada tiklanadi |
| Kontrast | Jest (`contrast.test.ts`) | Har aksent rang ikkala rejimda |
| Qurilma | Qo‘lda, `docs/QURILMADA_SINASH.md` | Kamera, mikrofon, eslatma, Face ID, widget, SQLite |

## 3. Bosqichlar bo‘yicha qabul qilish mezonlari va testlar

### Bosqich 1 — Poydevor
| Mezon | Test |
|---|---|
| Eski ruxsatlar (hujjat, moliya, xotira) yangi markazga yo‘qolmasdan ko‘chadi | Jest: settings `v5 → v6` migratsiyasi |
| O‘chiq darajadagi amal modelga yuborilmaydi | Jest: `toolsForPermissions` |
| O‘chirish amali «avtomatik» rejimda ham tasdiq so‘raydi | Jest |
| Qidiruv suhbat, O‘quv markazi, kalendar, qarz va maqsadni topadi | Jest: `searchIndex` |
| `toshkent` = `Тошкент` = `toshkent'`; `xona` ≈ `hona` | Jest: `normalize` |
| Natijani bosganda aniq yozuv ochiladi | e2e |
| Har aksent rang WCAG ≥ 4.5 | Jest |
| 130% shriftda tab yozuvlari kesilmaydi | e2e skrinshot + o‘lcham |
| Yashirilgan kartochka Bosh sahifada ko‘rinmaydi, tartib saqlanadi | e2e (qayta yuklashdan keyin) |

### Bosqich 2 — Daily Briefing va Productivity
| Mezon | Test |
|---|---|
| AI'siz ham to‘liq hisobot chiqadi | Jest: `buildBriefing` (AI o‘chiq) |
| Moliya qismi faqat ruxsat bo‘lsa ko‘rinadi | Jest + e2e |
| Ertalab va kechqurun eslatmalari belgilangan vaqtga qo‘yiladi, o‘zgarganda yangilanadi | Jest: notifications sinxroni |
| Streak kun almashganda to‘g‘ri hisoblanadi (soat mintaqasi, o‘tkazib yuborilgan kun) | Jest |
| Eisenhower: vazifa to‘g‘ri chorakka tushadi | Jest |
| Samaradorlik tahlili: eng samarali soat va kam vaqt ajratilgan fan | Jest |

### Bosqich 3 — Second Brain
| Mezon | Test |
|---|---|
| Ikki hujjat tizimini birlashtirish: hamma konspekt, fayl va PDF joyida qoladi | Jest: migratsiya, oldin va keyin soni hamda mazmuni bir xil |
| Migratsiyadan oldin avtomatik zaxira olinadi | Jest |
| `[[Nom]]` havolasi, backlinks; nom o‘zgarsa havolalar yangilanadi | Jest |
| Graf: tugun va qirralar soni to‘g‘ri | Jest |
| AI javobi faqat berilgan bo‘laklarga tayanadi, manba ko‘rsatiladi, noto‘g‘ri manba rad etiladi | Jest (mavjud `validate` qoidasi) |
| AI'ga ≤ N ta bo‘lak yuboriladi | Jest |

### Bosqich 4 — University Hub va Learning Path
| Mezon | Test |
|---|---|
| Semestr GPA va umumiy (kumulyativ) GPA kreditga qarab vaznlanadi | Jest: qo‘lda hisoblangan misollar, 0 kredit, bo‘sh semestr |
| ON/YN/JN og‘irliklari sozlanadi, yig‘indi 100% bo‘lmasa xato beradi | Jest |
| Eski baholar «joriy semestr»ga ko‘chadi | Jest: migratsiya |
| Yo‘l xaritasi bo‘sh vaqtdan oshmaydi, muddatga sig‘adi | Jest |
| Ortda qolganda qayta moslash taklifi chiqadi va qolgan ishni qayta taqsimlaydi | Jest |

### Bosqich 5 — Scanner va Lecture Recorder
| Mezon | Test |
|---|---|
| Ko‘p sahifali skan → PDF (sahifalar soni va tartibi to‘g‘ri) | Jest (`pdf-lib`) |
| Tasdiqsiz audio yoki rasm AI'ga yuborilmaydi | Jest |
| Hajm yoki daqiqa chegarasidan oshsa, qismlarga bo‘linadi yoki rad etiladi | Jest |
| Vaqt belgilari tartibli, audio uzunligidan oshmaydi | Jest: validatsiya |
| Rozilik eslatmasi birinchi yozuvdan oldin chiqadi | e2e |
| Yozish, pauza, davom ettirish, pleyer | 📱 qurilma |

### Bosqich 6 — Finance Pro va Life OS
| Mezon | Test |
|---|---|
| O‘tkazma daromad yoki xarajatga kirmaydi, ikki hamyon qoldig‘i to‘g‘ri | Jest |
| Eski tranzaksiyalar «Asosiy hamyon»ga ko‘chadi, umumiy qoldiq o‘zgarmaydi | Jest: finance `v2 → v3` |
| Prognoz «taxmin» deb belgilangan, takroriy to‘lovlar bilan mos | Jest |
| O‘chirilgan Life OS moduli menyuda yo‘q, ma’lumoti saqlanadi | e2e |
| Sog‘liq ma’lumoti ruxsatsiz AI so‘roviga kirmaydi | Jest |

### Bosqich 7 — Agent 2.0 va Multi AI
| Mezon | Test |
|---|---|
| Agent bajarishdan oldin amal rejasini ko‘rsatadi, keyin natijani tekshiradi | Jest: soxta provayder |
| Ulanmagan provayder tanlab bo‘lmaydi, Auto Mode uni tanlamaydi | Jest |
| Rejim (tezkor yoki chuqur) model va token chegarasini o‘zgartiradi | Jest |

### Bosqich 8 — Native integratsiyalar (development build)
| Mezon | Test |
|---|---|
| `expo prebuild` xatosiz, ruxsat matnlari o‘zbekcha | prebuild (vaqtinchalik nusxada) |
| Widget ma’lumoti ilova ichidagi ma’lumot bilan bir xil, moliya yashirin | 📱 |
| Tizim kalendari: faqat siz tanlagan kalendarga yoziladi | 📱 |
| Deep link faqat ekran ochadi | Jest + 📱 |

### Bosqich 9 — Yakuniy
- Katta ma’lumot bilan sinov: 5 000 tranzaksiya, 200 suhbat, 2 000 kartochka. Ekran 1 soniyadan tez ochilishi kerak (e2e o‘lchov).
- Barcha migratsiyalarni ketma-ket sinash: 1.0 formatdagi ma’lumotdan 3.0 gacha.
- `docs/QURILMADA_SINASH.md` bo‘yicha iPhone va Android telefonda to‘liq sinov.
