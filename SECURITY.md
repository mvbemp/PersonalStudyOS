# Xavfsizlik va maxfiylik — Personal Study OS

Sana: 2026-yil 30-noyabr. Ushbu hujjat hozirgi himoyani (2.0) va 3.0 modullari olib keladigan yangi xavflarni tavsiflaydi.

## 1. Asosiy tamoyillar

1. **Ma’lumot telefonda qoladi.** Login, server va bulut yo‘q.
2. **AI'ga faqat kerakli qism yuboriladi**, ya’ni butun baza emas, savolga mos bo‘laklar.
3. **Har bir nozik turdagi ma’lumot uchun alohida ruxsat.** Turlar: hujjat, moliya, xotira, audio va sog‘liq.
4. **Kalitlar faqat SecureStore'da saqlanadi.** Ular kodda, zaxira faylida va logda bo‘lmaydi.
5. **AI'ning muhim amallari tasdiq bilan bajariladi.** O‘chirish hech qachon tasdiqsiz bo‘lmaydi.
6. **Pullik xizmat yoki native ruxsat** egasining (sizning) tasdig‘isiz yoqilmaydi.

## 2. Hozirgi himoya (2.0)

| Soha | Himoya | Qayerda |
|---|---|---|
| Ilovaga kirish | Face ID, Touch ID yoki Android biometriyasi. Fonga o‘tib, qaytganda qayta qulflanadi | `lib/biometric.ts`, `components/AppLock.tsx` |
| API kalit | SecureStore, ekranda niqoblangan holda ko‘rinadi. Repoda kalit izlari skaner qilinadi (test) | `lib/secureKey.ts`, `lib/secrets.test.ts` |
| Zaxira | AES-256-GCM, PBKDF2-SHA256 (120 000 takror). Zaxiraga faqat ruxsat etilgan bo‘limlar kiradi. Kalit izi topilsa, eksport to‘xtaydi | `lib/backupFormat.ts`, `lib/backup.ts` |
| Tiklash | Format, versiya, sha256 va zip-slip tekshiriladi. Tiklashdan oldin joriy holat nusxalanadi | `lib/backup.ts` |
| Ma’lumot yaxlitligi | Versiyalash va migratsiya. Buzilgan JSON qutqariladi. SQLite'ga ko‘chirish nusxa va tekshiruv bilan bajariladi | `lib/persist.ts`, `lib/storageMigration.ts` |
| AI agent | Qat’iy JSON-sxema, tasdiq, takror himoyasi, tarix va «Bekor qilish». Hujjat o‘qilgandan keyingi o‘zgartirish faqat tasdiq bilan | `features/ai/tools.ts`, `agent.ts` |
| Prompt injection | Hujjat, izoh va konspekt matni «ma’lumot, buyruq emas» deb belgilanadi (test bor) | `features/ai/agent.ts` |
| AI ruxsatlari | Hujjat (har biriga alohida), moliya (alohida) va xotira (yoqish va har yozuv) | `studyCenter/consent.ts`, `finance/aiFinance.ts`, `ai/memory.ts` |
| CSV | Formula in’ektsiyasidan himoya (`=`, `+`, `-`, `@` bilan boshlanuvchi katak) | `finance/exportCsv.ts` |
| Tarmoq | Timeout, bekor qilish, 429 limit, so‘rovlar chegarasi | `ai/request.ts`, `lib/rateLimit.ts` |

## 3. 3.0 modullaridagi yangi xavflar va choralar

| # | Xavf | Modul | Chora |
|---|---|---|---|
| S1 | Ma’ruzada boshqa odamlar ovozini ruxsatsiz yozish | 3 | Birinchi yozuvdan oldin rozilik eslatmasi. Yozish paytida doim ko‘rinadigan qizil belgi |
| S2 | Audio yoki rasm tashqi AI'ga yuborilishi | 3, 4 | Har faylga alohida tasdiq oynasi: hajm, davomiylik va «Google'ga yuboriladi» degan yozuv. Tasdiqsiz yuborilmaydi (test) |
| S3 | Katta audio cheklanmagan sarf keltirishi | 3 | Daqiqa va MB chegarasi, qismlarga bo‘lish, qolgan kunlik limit ko‘rsatiladi |
| S4 | Sog‘liq ma’lumotlarining (uyqu, sport, suv) AI'ga tushishi | 10 | Alohida «sog‘liq» ruxsati, standart holatda o‘chiq. Agentda sog‘liq amallari yo‘q. Tibbiy tashxis berilmaydi |
| S5 | Lock Screen widgetida maxfiy ma’lumot (balans, baho) | 14 | Moliya widgetlari standart holatda yashirin rejimda («••••»). Lock Screen'da faqat dars va vazifa sarlavhasi chiqadi |
| S6 | Deep link yoki Shortcut orqali tasdiqsiz amal | 14 | Deep link faqat ekranni ochadi. Har qanday o‘zgartirish ilovada tasdiq so‘raydi. Parametrlar tekshiriladi |
| S7 | Boshqa ilovadan ulashilgan zararli fayl | 14 | Turi va hajmi tekshiriladi (mavjud `extract.ts` qoidasi). Matn «ishonchsiz» deb belgilanadi |
| S8 | `.ics` faylning buzilgan yoki juda katta bo‘lishi | 14 | Hodisalar soni va qator uzunligi cheklanadi. Import qilishdan oldin ko‘rinish chiqadi |
| S9 | PIN-kodni brute-force bilan topish | 15 | PBKDF2 xesh va tasodifiy salt SecureStore'da. 5 ta xato urinishdan keyin kutish vaqti oshib boradi. PIN zaxiraga kirmaydi |
| S10 | Bir nechta API kalitning (OpenAI, Claude…) chalkashishi | 8 | Har provayderga alohida SecureStore kaliti. Ulanmagan provayder hech qachon «ishlayapti» deb ko‘rsatilmaydi |
| S11 | Bilimlar bazasining butunlay AI'ga ketishi | 2 | Faqat eng mos bo‘laklar yuboriladi (limit belgilanadi). So‘rovda qaysi manbalar yuborilgani ko‘rsatiladi |
| S12 | Agentning yangi kuchli amallari | 7 | Ruxsat darajalari: o‘qish, yaratish, tahrir, o‘chirish, moliya. O‘chiq daraja amallari modelga berilmaydi |
| S13 | Moliya o‘tkazmalarida ikki marta hisoblash | 11 | O‘tkazma alohida tur bo‘ladi, daromad va xarajat yig‘indisiga kirmaydi (test) |
| S14 | HEMIS paroli | 6 | Saqlanmaydi. Rasmiy API tasdiqlanmaguncha integratsiya qilinmaydi |
| S15 | Bank ma’lumotlari | 11 | Bank akkauntiga ulanilmaydi, karta raqami va parol saqlanmaydi. Faqat hamyon nomi va qoldiq yuritiladi |

## 4. Maxfiylik markazi (Bosqich 1)

Bitta ekranda quyidagilar ko‘rinadi:
- har bir ruxsat, uning holati va «nimalar yuboriladi» degan tushuntirishi;
- AI agent darajalari;
- oxirgi 50 ta AI so‘rovining qisqa jurnali: vaqt, tur va qaysi bo‘limlardan ma’lumot ketgani. Matnning o‘zi jurnalga yozilmaydi;
- «Barcha AI ruxsatlarini o‘chirish» tugmasi;
- «Barcha ma’lumotni o‘chirish» tugmasi (ikki bosqichli tasdiq bilan).

## 5. Ma’lum cheklovlar

- Gemini bepul tarifida Google yuborilgan matndan xizmatni yaxshilash uchun foydalanishi mumkin. Foydalanuvchiga bu haqda ruxsat oynasida aytiladi.
- SQLite fayli shifrlanmagan (SQLCipher development build talab qiladi). Himoyani telefonning o‘z shifrlashi va ilova qulfi ta’minlaydi.
- Expo Go'da ruxsat matnlari Expo'niki bo‘ladi. Ilovaning o‘zbekcha ruxsat matnlari faqat development build'da chiqadi.

## 6. Muammo topilsa

Repo yopiq. Xavfsizlik muammosini GitHub Issues'ga yozmang, egasiga to‘g‘ridan-to‘g‘ri xabar bering.
