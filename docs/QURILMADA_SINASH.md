# Personal Study OS 2.0 — haqiqiy telefonda sinash

## 1. Expo Go cheklovlari (SDK 58)

| Imkoniyat | Expo Go | Development build |
|---|---|---|
| Mahalliy eslatmalar (dars, vazifa, imtihon, reja, Pomodoro) | ✅ ishlaydi | ✅ |
| Push (serverdan keladigan) bildirishnomalar | ❌ (Android'da SDK 53 dan beri yo'q) | ✅ — lekin ilovada ishlatilmaydi |
| Bildirishnoma ikonkasi / rangi / ovozini sozlash (`app.json` plagini) | ❌ Expo Go o'z ikonkasini ko'rsatadi | ✅ |
| Android 12+ da aniq vaqtli signal (`SCHEDULE_EXACT_ALARM`) | Expo Go ruxsatiga bog'liq — bir necha daqiqa kechikishi mumkin | ✅ ruxsatni o'zingiz boshqarasiz |
| Face ID | ✅ (Expo Go'ning o'z ruxsat matni bilan) | ✅ (ilovaning o'zbekcha ruxsat matni bilan) |

Manba: Expo hujjati — *"Push notifications … unavailable in Expo Go on Android from SDK 53 … Local notifications remain available in Expo Go."*

**Xulosa:** Smart Planner'ning hamma eslatmalari mahalliy, shuning uchun ularni **Expo Go'da sinash mumkin**.

## 2. Expo Go'da sinash (5 daqiqa)

1. Kompyuterda: `npx expo start --go --clear` → telefonda QR-kodni skanerlang. (`--go` shart: loyihada `expo-dev-client` bor, usiz QR-kod Expo Go uchun emas, development build uchun chiqadi.)
2. **Profil → Eslatmalar** → kalitni yoqing → telefon ruxsat so'raydi → **Ruxsat berish**.
3. **"Sinov eslatmasi (10 soniyadan keyin)"** ni bosing → ilovani fonga o'tkazing → 10 soniyada eslatma kelishi kerak.
4. **Dars eslatmasi:** Reja → Jadval → hozirgi vaqtdan ~20 daqiqa keyin boshlanadigan dars qo'shing (bugungi kun), eslatma "15 daq" → 5 daqiqada keladi.
5. **Tahrirlash sinxroni:** o'sha darsning vaqtini 10 daqiqaga suring → eski vaqtda eslatma **kelmasligi**, yangi vaqtda kelishi kerak.
6. **O'chirish sinxroni:** darsni o'chiring → eslatma umuman kelmasligi kerak.
7. **Reja eslatmasi:** Reja → Kalendar → bo'sh vaqtni bosing → reja qo'shing, eslatma "5 daq".
8. **Pomodoro:** Profil → Pomodoro → 15/3 → Boshlash → ilovani yoping → 15 daqiqada "Fokus vaqti tugadi" keladi; ilovani ochsangiz tanaffus boshlangan bo'ladi.
9. **Internetsiz:** telefonni Samolyot rejimiga o'tkazing → kalendar, reja qo'shish/tahrirlash, eslatmalar, Pomodoro, statistika ishlaydi; faqat "AI reja" internet so'raydi.

Muammo bo'lsa: Profil → Eslatmalar ekranida "N ta rejalashtirilgan" yozuvini tekshiring (0 bo'lsa — ruxsat yoki sozlama o'chiq).

## 3. Development build (App Store / Play Market'ga yaqin versiya)

Expo Go'dan farqi: ilova o'z nomi, ikonkasi va o'zbekcha ruxsat matnlari bilan o'rnatiladi.

`eas.json` tayyor: `development` (dev client, ichki tarqatish, Android APK), `development-simulator` (iOS simulator), `preview` (ichki sinov APK) va `production` (do'konlar uchun, versiya avtomatik oshadi). Hech narsa avtomatik nashr qilinmaydi — `eas submit` faqat siz ishga tushirsangiz.

```bash
npx eas-cli@latest login            # bepul Expo hisobi
npx eas-cli@latest init             # loyihani Expo hisobiga bog'laydi (app.json ga projectId yoziladi)
npx eas-cli@latest build --profile development --platform android   # APK — telefonga to'g'ridan-to'g'ri o'rnatiladi
# iPhone uchun Apple Developer hisobi (yillik to'lovli) kerak:
npx eas-cli@latest build --profile development --platform ios
```

So'ng `npx expo start --dev-client` va o'rnatilgan ilova orqali ulaning.

> Eslatma: EAS bepul tarifida build navbatda kutadi; pullik xizmatlar yoqilmaydi.

## 4. Ma'lum cheklovlar

- iPhone bir vaqtda ko'pi bilan **64** ta rejalashtirilgan eslatma saqlaydi — ilova eng yaqin **60** tasini qo'yadi, qolganlari keyingi ochilishda qo'shiladi.
- Bir martalik eslatmalar (vazifa, imtihon) **14 kun** oldindan rejalashtiriladi; ilova ochilganda yangilanadi.
- Telefon "Bezovta qilmaslik" / "Fokus" rejimida bo'lsa, eslatmalar ovozsiz keladi.

## 5. Personal Study OS 2.0 — yangi bo'limlarni tekshirish ro'yxati

**Birinchi ochilish (ma'lumot ko'chishi):** eski versiyada ma'lumoti bor telefonda yangi versiyani oching → Sozlamalar → «Ma'lumotlar ombori» da **SQLite** yozilishi va darslar, vazifalar, moliya, konspektlar, AI suhbatlari joyida bo'lishi kerak. Muammo bo'lsa — «Eski omborga qaytish».

**Zaxira:** Sozlamalar → Zaxira nusxa → «Parol bilan shifrlash» → saqlang (Telegram/Drive) → «Fayldan tiklash» → avval noto'g'ri parol (xato chiqishi kerak), keyin to'g'risi → tarkib ko'rsatiladi → tiklanadi.

**AI O'quv markazi:** Profil → AI O'quv markazi → PDF yuklang (10–30 bet) → «Matnni ajratish» → o'rtada «To'xtatish» → «Davom ettirish» → «AI tahlil qilsin» → Savol bo'limida manba beti ko'rinadi → 10 savollik test → xatolardan kartochka → Takrorlash.

**Smart Finance:** Moliya → «Chek» → haqiqiy chek surati → summa/sana tekshiriladi → saqlash. Byudjet → ovqat limiti → limitga yaqin xarajat → ogohlantirish. Takroriy → «Internet» oylik → bugungi yozuv bir marta paydo bo'ladi.

**Mavzu:** telefon sozlamasida qorong'i/yorug' rejimni almashtiring — ilova, splash va tizim oynalari mos ravishda o'zgaradi.

**Internetsiz:** Samolyot rejimida hamma bo'lim ishlaydi; AI funksiyalari «Internetga ulanib bo'lmadi» deydi, ma'lumot yo'qolmaydi.

## 6. Personal Study OS 3.0 — telefonda tekshirish (Bosqich 1–5)

Hammasi Expo Go’da: `npx expo start --go`.

1. **Maxfiylik markazi** (Profil → Maxfiylik markazi): «O‘chirish» darajasini o‘chiring → AI chatda «darsni o‘chir» deng → AI buni qila olmasligini aytishi kerak.
2. **Shaxsiylashtirish** (Profil → Shaxsiylashtirish): aksent rang, «Juda katta» shrift → pastki menyu yozuvlari kesilmasligi kerak; telefon sozlamalarida ham shriftni kattalashtirib ko‘ring.
3. **Kunlik hisobot**: Kunlik hisobot → «Ertalabki hisobot» vaqtini hozirdan 2 daqiqa keyinga qo‘ying (Eslatmalar yoqilgan bo‘lsin) → eslatma kelishi va **bosilganda hisobot ochilishi** kerak.
4. **Odatlar**: odat qo‘shing, bugun belgilang → ertaga streak 1 bo‘lib qolishi, keyingi kuni belgilansa 2 bo‘lishi kerak.
5. **Ma’ruza yozuvchisi** (O‘quv markazi → Ma’ruza yozuvchisi):
   - 1–2 daqiqa yozing (pauza bilan), ekran o‘chmasligini tekshiring.
   - Pleyerda tinglang, ±15 s.
   - «Matnga aylantirish» — **m4a fayl Gemini’da qabul qilinishini tekshiring** (veb sinovda webm ishlatilgan). Agar xato chiqsa, xabar matnini yuboring.
   - Konspekt → «Test va kartochka» → O‘quv markazida test yarating.
   - Telefonni qulflab ko‘ring: Expo Go’da yozish to‘xtashi mumkin (fonda yozish — development build).
6. **Aqlli skaner**: kamera bilan 2–3 sahifa, «kesish»ni sinang, aylantiring → «PDF yaratish» → ulashish oynasida PDF ochilishi kerak; «Masalani yechish» va «Mening yechimimni tekshirish» rejimlari; «Test va kartochka» → O‘quv markazida matn ajratilishi.
7. **Bilimlar bazasi**: [[havola]] bilan 2 ta yozuv, xarita, «Bazadan so‘rash».
8. **University Hub**: yangi semestr, JN/ON/YN qoidasi; **Yo‘l xaritasi** → «Kalendarga qo‘shish» → Reja → Kalendar’da ko‘rinishi.
