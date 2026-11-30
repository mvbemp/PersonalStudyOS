# O‘zgarishlar tarixi

Format: [Keep a Changelog](https://keepachangelog.com/) uslubida, sanalar — 2026 yil.

## [3.0.0-dev] — ishlanmoqda

### Bosqich 5 — Kamera va ovoz (30-noyabr)
- **Ma’ruza yozuvchisi** (`/maruza`): mikrofon orqali yozish (`expo-audio`, Expo Go’da ishlaydi), pauza/davom, 90 daqiqa chegarasi, yozish paytida ekran o‘chmaydi (`expo-keep-awake`), birinchi yozuvdan oldin boshqalarning roziligi haqida eslatma; nutq uchun ixcham sifat (mono, 32 kbit/s ≈ 0.25 MB/daqiqa), fayl `Documents/audio` da (zaxiraga kiradi). Fan bo‘yicha saqlash, pleyer (±15 s, vaqtga o‘tish).
- **Ovozdan matn** (Gemini, har safar tasdiq bilan; hajm, daqiqa va token taxmini ko‘rsatiladi): o‘zbek/rus/ingliz yoki avto, vaqt belgilari (to‘qilgan/yozuvdan tashqari vaqtlar rad etiladi), matnni bosib o‘sha joydan tinglash; cheklov — 60 daqiqa va 14 MB. **AI konspekt:** xulosa, asosiy fikrlar, tushunchalar, formulalar. **Test va kartochkalar** — matn O‘quv markaziga qo‘shiladi; konspektni bilimlar bazasiga saqlash.
- **Aqlli skaner** (`/skaner`): kamera/galereya (bir nechta sahifa, 20 tagacha), tizim muharririda kesish, aylantirish, tartiblash, sifat tekshiruvi (o‘lcham, xiralik); **PDF yaratish** (A4, telefonda) va ulashish; AI rejimlari — masalani yechish, bosqichma-bosqich tushuntirish, **yechimni tekshirish** (xatolar va baho), tarjima, konspekt, matnni olish (qo‘lyozma, formula, jadval); javobda rasm sifati va noaniq joylar, «tekshirilgan fakt emas» ogohlantirishi; O‘quv markaziga qo‘shish (test, kartochka).
- Perspektivani avtomatik tuzatish va fonda yozish — development build talab qiladi (Bosqich 8).
- Yangi kutubxonalar (bepul, Expo Go’da bor): `expo-audio`, `expo-asset`, `expo-keep-awake`. Mikrofon ruxsati matni o‘zbekcha.

### Bosqich 4 — Akademik: University Hub va O‘quv yo‘l xaritasi (30-noyabr)
- **University Hub** (`/universitet`): semestrlar (qo‘shish, almashtirish, nomlash; bahosi bor semestr o‘chirilmaydi), semestr va **umumiy (kumulyativ) GPA** kredit bo‘yicha, o‘tilgan kreditlar, fanlar kartochkasi (o‘qituvchi, xona, haftalik darslar, natija, JN/ON/MT/YN bo‘yicha foizlar), yaqin imtihon sanalari.
- **Baholash qoidasi** (`/universitet/sozlama`): «har baho vazni» (avvalgi usul, standart) yoki **JN/ON/MT/YN ulushlari** (yig‘indi 100% tekshiriladi); o‘tish chegarasi, **YN ga kirish sharti**, qoldirilgan darslar chegarasi — ogohlantirishlar bilan. Kiritilmagan nazoratlar bo‘lsa natija «taxminiy».
- Akademik store v1 → v2: eski baholar «Joriy semestr»ga tegishli, baholash usuli o‘zgarmaydi (GPA avvalgidek). Yangi baho turi — «Mustaqil ta’lim». Akademik ekran, O‘quv markazi va AI `academic_summary` faol semestrni hisobga oladi.
- **HEMIS** integratsiyasi qilinmadi (rasmiy ochiq API tasdiqlanmagan) — ilovada ogohlantirish.
- **O‘quv yo‘l xaritasi** (`/yol-xaritasi`): mavzu, daraja, maqsad, muddat (≤ 6 oy), kunlik vaqt va haftalik kunlar; reja AI bilan (faqat mavzu/daraja/maqsad yuboriladi, javob tekshiriladi va haftalar soniga moslanadi) yoki **AI’siz shablon** bilan. Kunlik vazifalar: o‘qish → amaliyot, o‘tgan hafta takrorlanadi, har hafta nazorat testi (AI Test’ga o‘tish); progress va «ortda qolish», **rejani qayta moslash**, keyingi 7 kunni bo‘sh vaqtlarga **Smart Planner** kalendariga qo‘shish (takrorsiz).

### Bosqich 3 — Second Brain (30-noyabr)
- **Bilimlar bazasi** (`/hujjatlar`): konspektlar va O‘quv markazi hujjatlari bitta ro‘yxatda — ma’lumot **ko‘chirilmadi**, yangi maydonlar faqat qo‘shildi (eski yozuvlar «konspekt» hisoblanadi). Yozuv turlari: konspekt, g‘oya, qayd, kitob, havola; teglar, papkalar, sevimlilar; kirill/lotin qidiruv.
- `[[Sarlavha]]` ichki havolalari, **backlinks**, topilmagan havoladan yangi yozuv yaratish; sarlavha o‘zgarsa boshqa yozuvlardagi havolalar avtomatik yangilanadi.
- **Bilimlar xaritasi** (`/hujjatlar/graf`): havola, umumiy teg va fan bo‘yicha bog‘lanishlar (deterministik joylashuv, tugunni bosib ochish).
- **O‘xshash yozuvlar** (TF-IDF, telefonda) va **takroriy yozuvlar** (bir xil sarlavha yoki matn ≥ 60% bir xil) — birlashtirish havolalarni ham ko‘chiradi.
- **Bazadan so‘rash** (`/hujjatlar/savol`): savolga mos parchalar telefonda tanlanadi, faqat ular (tasdiq bilan) AI’ga ketadi; javobda [#raqam] manbalar, to‘qilgan manba rad etiladi; AI ruxsati berilmagan hujjatlar ishlatilmaydi. Semantik qidiruv uchun interfeys tayyor.
- Yozuvni **AI bilan umumlashtirish** (xulosa + asosiy fikrlar, matnga qo‘shish).
- Fayllar ro‘yxatidagi ichma-ich tugma tuzatildi.

### Bosqich 2 — Kundalik foyda (30-noyabr)
- **Kunlik hisobot** (`/kunlik-hisobot`): ertalab — darslar, keyingi dars, bugungi va kechikkan vazifalar, yaqin imtihonlar, bo‘sh vaqtlar, maqsad va odatlar, (ixtiyoriy) moliya, mahalliy tavsiyalar; kechqurun — bajarilgan/bajarilmagan, o‘qish vaqti, odatlar, kun ko‘rsatkichi (0–100), ertangi kun. Hammasi AI’siz hisoblanadi; «AI tavsiyasi» — ixtiyoriy (faqat sarlavha va raqamlar yuboriladi, moliya — ruxsat bilan). Belgilangan vaqtda mahalliy eslatma, bosilganda hisobot ochiladi.
- **Samaradorlik markazi** (`/samaradorlik`): kunlik, haftalik va shaxsiy maqsadlar (takror himoyasi, progress); odatlar (hafta kunlari, ikonka, rang) va streak (faqat rejadagi kunlar sanaladi); Eisenhower matritsasi; haftalik statistika — o‘qish vaqti grafigi, eng samarali soat, kam vaqt ajratilgan fanlar, kechiktirilgan vazifalar, odatlar foizi, o‘tgan haftaga solishtirish, mahalliy va AI tahlil.
- Bosh sahifada yangi kartochkalar: «Kunlik hisobot» va «Odatlar va maqsadlar» (yangi kartochka saqlangan tartibda standart joyiga qo‘shiladi).
- Kalendar asboblar qatoriga «Kunlik hisobot» va «Odat va maqsad».
- **Tuzatildi:** xonasi va o‘qituvchisi kiritilmagan dars Bosh sahifada «Unexpected text node» xatosini chiqarardi (bo‘sh satr `View` ichida).

### Bosqich 1 — Poydevor (30-noyabr)
- **Maxfiylik markazi** (`/maxfiylik`): moliya, AI xotirasi va hujjat ruxsatlari bitta ekranda; AI agent ruxsat darajalari (o‘qish, yaratish, tahrir, o‘chirish, moliya) — o‘chiq darajadagi amallar AI'ga umuman berilmaydi; o‘chirish har doim tasdiq bilan; oxirgi 50 ta AI so‘rovi jurnali (matnsiz); «Barcha AI ruxsatlarini o‘chirish».
- **Universal qidiruv 2.0:** AI suhbatlari, O‘quv markazi hujjatlari, testlar, kartochkalar, kalendar rejalari, jamg‘arma va qarzlar qo‘shildi; kirill ↔ lotin, `o‘/o'/o` va `x/h` farqi hisobga olinmaydi; bir nechta so‘z; bo‘lim va sana filtri; qidiruv tarixi; natijadan aynan o‘sha yozuv (masalan, suhbat) ochiladi.
- **Shaxsiylashtirish** (`/korinish`): 4 ta aksent rang (kontrast testidan o‘tgan), shrift o‘lchami 90–130%, Bosh sahifa kartochkalarini tartiblash va yashirish, AI nomi, avatari (4 xil), javob uzunligi va uslubi.
- Sozlamalar v5 → v6 migratsiyasi (eski sozlamalar saqlanadi), zaxiraga yangi `privacy` bo‘limi.

## [2.0.0] — 29-noyabr

### Qo‘shildi
- **Yakuniy tekshiruv:** ilova ikonkasi (iOS, Android adaptive + monoxrom), splash ekran (qorong‘i/yorug‘), `eas.json` (development, preview, production), `bundleIdentifier`/`package`, `expo-system-ui` (tizim oynalari dark/light rejimga moslashadi), `expo-dev-client`.
- **Saqlash tizimi 2.0:** telefonda expo-sqlite ombori (vaqt va versiya metama’lumoti bilan), AsyncStorage’dan xavfsiz migratsiya (avval zaxira, nusxa + tekshiruv, asl ma’lumot saqlanadi, favqulodda orqaga qaytish), kechiktirilgan yozish; zaxira v2 — ZIP (barcha bo‘limlar, AI suhbatlari, PDF/rasm/matn fayllari), ixtiyoriy AES-256-GCM shifrlash, tiklashdan oldin to‘liq tekshiruv; Supabase sinxronizatsiyasi uchun interfeys (o‘chiq).
- **Smart Finance 2.0:** kun/hafta/oy/yil hisobotlari, interaktiv grafiklar, byudjet va kategoriya limitlari bilan ogohlantirish, jamg‘arma maqsadlari, qarzlar, takrorlanuvchi to‘lovlar, moliyaviy kalendar, qidiruv/filtr, CSV eksport, AI kategoriyalash, AI oylik tahlil va tejash tavsiyalari, chek rasmini o‘qish (tasdiqdan keyin saqlash), moliya uchun alohida AI ruxsati.
- **AI O‘quv markazi:** hujjatlar (PDF qismma-qism, DOCX/TXT telefonda), tushuntirish, konspekt, atamalar, manbali savol-javob; AI test; kartochkalar va takrorlash tizimi; imtihonga tayyorgarlik; baholar, sozlanadigan GPA, davomat; AI yordamchiga yangi amallar.
- **AI 2.0:** provayderlar tizimi (Gemini ulangan; OpenAI/Claude/Perplexity — ulanmagan), Auto Mode, streaming, to‘xtatish, qayta yaratish, Markdown va formulalar, suhbatlar tarixi, ovoz chiqarib o‘qish, AI xotirasi, yangi agent amallari, «Bekor qilish», qat’iy argument tekshiruvi, so‘rovlar limiti.

### O‘zgartirildi
- Ortiqcha renderlar kamaytirildi (`useShallow` selektorlar, chat xabarlari `memo`), `pdf-lib` faqat kerak bo‘lganda yuklanadi, AI avatari 778 KB → 177 KB.
- Test kutubxonalari `devDependencies` ga ko‘chirildi (production audit: 22 → 3 ogohlantirish, qolganlari Expo CLI ichida).

### Tuzatildi
- Pastki menyuda «Reja» yozuvidagi «j» harfi kesilishi.
- Limitga aynan teng xarajatda noto‘g‘ri «limit 0 so‘mga oshdi» xabari.
- `pdf-lib` → `tslib` sababli ilova ochilishda yiqilishi (metro.config.js).
- Zustand selektorlaridagi cheksiz qayta chizilish, ichma-ich tugmalar (web), formula bo‘shliqlari.

## [1.3.0] — 29-noyabr — Smart Planner
- Kalendar (kun/hafta/oy), shaxsiy rejalar, bo‘sh vaqtlar, AI kunlik reja, Pomodoro, mahalliy eslatmalar.

## [1.2.0] — 28–29-noyabr — Yangi dizayn
- Pastki navigatsiya, yangi Bosh sahifa, umumiy qidiruv, Profil; yorug‘/qorong‘i/avtomatik mavzu; yagona palitra va kontrast testlari.

## [1.1.0] — 28-noyabr — Ishonchlilik va xavfsizlik
- Ma’lumot versiyalash va migratsiya, buzilgan ma’lumotdan himoya, zaxira nusxa, Face ID qulfi, AI amallari uchun tasdiq, takror himoyasi, amallar tarixi, maxfiy kalit skaneri, Jest va ESLint.

## [1.0.0] — 28-noyabr — MVP
- Dars jadvali, vazifalar, moliya, hujjatlar va konspektlar, Gemini asosidagi AI yordamchi (amallar bajarish, rasm tahlili).
