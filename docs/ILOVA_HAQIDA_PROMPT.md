Sen tajribali mobil ilova arxitektori, React Native/Expo mutaxassisi, UX dizayner va xavfsizlik bo'yicha ekspertsan. Quyida men yaratayotgan "Personal Study OS" ilovasining to'liq tavsifi berilgan. Uni chuqur tahlil qilib, javobingni O'ZBEK tilida (lotin yozuvida) yoz.

# 1. ILOVA HAQIDA

**Nomi:** Personal Study OS
**Maqsadi:** talabaning shaxsiy "o'qish operatsion tizimi" — dars jadvali, vazifalar, konspekt/hujjatlar, shaxsiy moliya va AI yordamchini bitta mobil ilovada birlashtirish.
**Foydalanuvchi:** O'zbekistondagi talaba (OTM/kollej). Hozircha bitta foydalanuvchi — muallifning o'zi (shaxsiy foydalanish).
**Til:** butun interfeys O'ZBEK tilida, LOTIN yozuvida (o‘, g‘ harflari bilan). AI ham standart holatda o'zbekcha javob beradi.
**Muallif:** dasturlashni endi o'rganayotgan boshlovchi; ilova AI (Claude Code) yordamida bosqichma-bosqich qurilgan.
**Holati:** ishlaydigan prototip (MVP). Kod ~5 700 qator TypeScript, 52 ta fayl.

# 2. DIZAYN

- Faqat qorong'i (premium dark) rejim: to'q navy fon (#0A0F1E), kartochkalar #121A2F.
- Urg'u ranglari: ko'k (#4F7CFF) va binafsha (#8B5CF6), ko'k→binafsha gradientlar.
- Minimalist, yumaloq burchakli kartochkalar, Ionicons ikonkalari.
- AI yordamchining 3D robot-avatari (rasm, 1:1).
- Barcha ranglar bitta faylda (src/constants/theme.ts).

# 3. TEXNOLOGIYALAR

- React Native 0.88 + Expo SDK 58 + TypeScript 6 (strict)
- Expo Router 58 (fayl asosidagi navigatsiya, Stack; formalar modal ko'rinishida)
- Holat (state): zustand 5 + persist middleware
- Saqlash: AsyncStorage (har bir bo'lim alohida kalit bilan), maxfiy kalit uchun expo-secure-store
- Fayllar: expo-file-system (yangi File/Directory/Paths API), expo-document-picker, expo-sharing
- Rasmlar: expo-image, expo-image-picker, expo-image-manipulator
- AI: Google Gemini API (model: gemini-3.5-flash-lite, bepul tarif), SDK'siz — oddiy fetch() orqali REST (v1beta generateContent)
- Server (backend) YO'Q. Login/akkaunt YO'Q. Barcha ma'lumot faqat telefonda.

# 4. ARXITEKTURA

```
src/
├── app/            ← ekranlar (Expo Router): index, ai-yordamchi, sozlamalar,
│                     dars-jadvali/{index,dars}, mening-oqishim/{index,vazifa},
│                     hujjatlar/{index,konspekt}, moliya/{index,amal}
├── features/       ← har bir bo'lim alohida: schedule, study, finance, documents, ai, settings
│   └── <bo'lim>/   types.ts (turlar), store.ts (zustand + persist), utils.ts (toza mantiq), components/
├── components/     ← umumiy UI: Button, EmptyState, ModuleCard, AiAvatar, form/(TextField, TimeField, DateField, ChipSelect)
├── lib/            ← asboblar: storage.ts, secureKey.ts, dates.ts, money.ts, confirm.ts, id.ts
├── constants/      ← theme.ts, modules.ts
└── hooks/          ← useNow (har 30 soniyada vaqtni yangilaydi)
```

Qoidalar: ma'lumot faqat store'da yashaydi; ekranlar store'dan o'qiydi; hisob-kitoblar utils.ts'da (ekransiz toza funksiyalar); sanalar "YYYY-MM-DD" matn sifatida saqlanadi.

# 5. FUNKSIYALAR (bo'limlar)

**5.1 Bosh sahifa**
- Ism bilan salomlashish (kun vaqtiga qarab: Xayrli tong/kun/kech), o'zbekcha sana.
- "Bugungi darslar": vaqt chizig'i, har bir dars holati — tugagan / Hozir (progress chizig'i, "Tugashiga X daqiqa qoldi") / Keyingi ("X daqiqadan keyin").
- "Bugungi vazifalar": bugungi va muddati o'tgan vazifalar, shu yerda belgilash mumkin.
- Gradientli "AI bilan suhbat" kartochkasi.
- 6 ta bo'lim kartochkasi (3×2 to'r).

**5.2 Dars jadvali**
- Haftalik jadval, kun tanlash (Du…Ya). Dars: kun, boshlanish/tugash vaqti, fan, tur (Ma'ruza/Amaliyot/Seminar/Laboratoriya), xona, o'qituvchi.
- Qo'shish/tahrirlash/o'chirish; tekshiruv: vaqt formati, tugash > boshlanish, boshqa dars bilan vaqt to'qnashuvi.
- Birinchi ochilishda namuna darslar; "Butun jadvalni tozalash".

**5.3 Mening o'qishim (vazifalar)**
- Vazifa: nom, fan (dars jadvalidagi fanlardan tez tanlash), muddat (Bugun/Ertaga/1 haftadan so'ng/Muddatsiz yoki qo'lda KK.OO.YYYY), muhimlik (Past/O'rta/Yuqori), izoh.
- Guruhlash: Muddati o'tgan / Bugun / Ertaga / Shu hafta / Keyinroq / Muddatsiz. "Faol" va "Bajarilgan" bo'limlari, umumiy progress.

**5.4 Hujjatlar**
- Konspektlar: sarlavha, fan, matn; matn ichidan qidirish.
- Fayllar: PDF/rasm/Word va h.k. tanlanadi, ilovaning doimiy papkasiga nusxalanadi, tizim "Ulashish/Ochish" oynasi orqali ochiladi, o'chiriladi (faqat telefonda; brauzerda ishlamaydi).

**5.5 Mening moliyam**
- Daromad/xarajat yozuvlari (so'mda), kategoriyalar (Ovqat, Transport, O'qish, Ijara, Aloqa, Kiyim, Dam olish, Boshqa / Stipendiya, Ish haqi, Oiladan).
- Umumiy balans, oy bo'yicha daromad/xarajat, xarajatlar taqsimoti (foiz chiziqlari), sana bo'yicha guruhlangan ro'yxat, oylar orasida o'tish. Summa formati: "1 250 000 so‘m".

**5.6 AI yordamchi (Gemini)**
- Chat: AI xabarlari yonida avatar, "Yozmoqda..." holati, tayyor taklif-savollar, "Yangi suhbat", tarix saqlanadi.
- Kontekst: har so'rovga talabaning bugungi ma'lumotlari qo'shiladi (sana, keyingi 7 kun sanalari, bugungi darslar holati bilan, bajarilmagan vazifalar, ism, javob tili).
- AMALLAR (function calling, 12 ta funksiya): darslarni ko'rish/qo'shish/o'chirish; vazifalarni ko'rish/qo'shish/bajarildi deb belgilash/o'chirish; daromad/xarajat yozish, moliyaviy hisobot, yozuvni o'chirish; konspekt yozish va qidirish. Misol: "Bugun tushlikka 25 000 sarfladim" → AI xarajatni o'zi yozadi; bajarilgan amallar javob ostida yashil belgi bilan ko'rinadi. Ilova AI argumentlarini tekshiradi (to'qnashuv, o'tib ketgan sana, noto'g'ri summa) va xatoni AI'ga qaytaradi.
- RASM TAHLILI: kamera/galereyadan rasm → 1600 px gacha kichraytirib, JPEG (0.7) → Gemini'ga inlineData sifatida. AI rasmdagi masalalarni yechadi, test javobini tanlaydi, talabaning ishlanmasini tekshirib xatosini ko'rsatadi. Oxirgi 2 ta rasm keyingi savollarda ham yuboriladi.
- Qoidalar: Markdown ishlatmaydi (oddiy matn), o'chirishdan oldin tasdiq so'raydi, ma'lumot yetishmasa savol beradi; javob tili sozlamada (O'zbek/Rus/Ingliz).
- Texnik: funksiya chaqiruvlarida Gemini "thoughtSignature" qismlari o'zgarishsiz qaytariladi; bitta savolga ko'pi bilan 6 marta amal; tarixdan oxirgi 30 xabar yuboriladi; 60 soniya timeout; xatolar o'zbekcha (noto'g'ri kalit, 429 limit, internet yo'q va h.k.).

**5.7 Sozlamalar**
- Ism; Gemini API kalitini kiritish/almashtirish/o'chirish (expo-secure-store'da, ekranda yashirin ko'rinishda); AI javob tili; har bir bo'lim ma'lumotini alohida tozalash; namuna jadvalni tiklash; ilova versiyasi.

# 6. XAVFSIZLIK VA MA'LUMOTLAR

- API kalit foydalanuvchining o'zi tomonidan kiritiladi va telefonning himoyalangan omborida saqlanadi; so'rovlar to'g'ridan-to'g'ri telefondan Google'ga ketadi (backend proksi yo'q) — bu faqat shaxsiy foydalanish uchun maqbul.
- Gemini bepul tarifida Google so'rov matnlaridan o'z xizmatlarini yaxshilashda foydalanishi mumkin (foydalanuvchi ogohlantirilgan).
- Barcha ma'lumot faqat qurilmada; zaxira nusxa (backup) va sinxronizatsiya yo'q.

# 7. SINOV HOLATI

- TypeScript strict — xatosiz; expo-doctor 20/20; iOS va Android bundle muvaffaqiyatli.
- Brauzerda (React Native Web, development rejimi) headless Chrome orqali avtomatik "click-through" sinovlar: barcha bo'limlar, AI amallari (soxta Gemini javoblari bilan), haqiqiy Gemini kaliti bilan suhbat va rasm tahlili — o'tgan.
- Haqiqiy telefonda (Expo Go) hali to'liq sinalmagan; kamera faqat telefonda sinaladi.
- Loyihada avtomatik unit/integration testlar (Jest va h.k.) YO'Q — sinovlar tashqi skriptlar bilan qilingan.

# 8. MA'LUM CHEKLOVLAR

- Backend, login, bulutli sinxronizatsiya, zaxira nusxa yo'q.
- Eslatma/bildirishnomalar (push/local notifications) yo'q — masalan, dars boshlanishidan oldin eslatish.
- AI javoblari to'liq kelgach ko'rsatiladi (streaming yo'q); Markdown/formula render yo'q.
- AI darsni tahrirlay olmaydi (faqat o'chirib, qayta qo'shadi); vazifa matnini tahrirlash funksiyasi yo'q.
- Valyuta faqat so'm; byudjet/limit rejalash yo'q.
- Faqat qorong'i rejim; to'liq accessibility auditi qilinmagan.
- Fayl va konspektlar AI tomonidan to'liq o'qilmaydi (PDF ichini tahlil qilish yo'q).
- Git'da commitlar hali yo'q.

# 9. SENDAN SO'RAYMAN

Iltimos, quyidagilar bo'yicha aniq, amaliy tahlil ber:

1. **Umumiy baho:** g'oya va hozirgi holat qanchalik yaxshi? 1–10 ball bilan, sababini ayt.
2. **Arxitektura:** tuzilma to'g'rimi? Ilova kattalashganda qanday muammolar chiqadi? Nimani hozir o'zgartirish kerak?
3. **Xavfsizlik va maxfiylik:** eng katta xavflar va ularni qanday kamaytirish (ayniqsa API kalit va shaxsiy ma'lumotlar).
4. **UX va dizayn:** talaba uchun qulaymi? Nima ortiqcha, nima yetishmaydi?
5. **AI yordamchi:** funksiya chaqiruvlari va rasm tahlili yondashuvi to'g'rimi? Qanday yaxshilash mumkin (aniqlik, xarajat, tezlik)?
6. **Yetishmayotgan muhim funksiyalar:** talabalar uchun eng foydali 5–10 ta yangi funksiya, muhimlik tartibida.
7. **Keyingi qadamlar:** boshlovchi dasturchi uchun keyingi 5 ta qadam, aniq tartibda (nima birinchi, nima keyin).
8. **Ilovani boshqalarga tarqatish yoki sotish** uchun nima qilish kerak (backend, App Store/Play Market, monetizatsiya)?

Javobni sarlavhalar bilan, qisqa va tushunarli qilib yoz; texnik atamalarni oddiy so'zlar bilan izohla.
