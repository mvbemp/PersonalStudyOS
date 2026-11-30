# Personal Study OS 3.0 — rivojlantirish yo‘l xaritasi

Sana: 2026-yil 30-noyabr. Holat: **Bosqich 0–5 tugadi.** Foydalanuvchi barcha bosqichlarni ketma-ket bajarishni tasdiqladi (30-noyabr).

Har bir bosqich bir xil tartibda o‘tadi:
1. Reja tuziladi.
2. Siz rejani tasdiqlaysiz.
3. Kod yoziladi.
4. Testlar o‘tkaziladi: Jest, tsc, lint, expo-doctor, e2e.
5. Git commit va push qilinadi.
6. Sizga hisobot beriladi.
7. Keyingi bosqichga faqat sizning tasdig‘ingizdan keyin o‘tiladi.

Funksiyalarning batafsil holati [FEATURE_STATUS.md](FEATURE_STATUS.md) da, testlar [TEST_PLAN.md](TEST_PLAN.md) da.

## 1. Audit xulosasi

**Git:**
- `main` toza, 19 ta commit.
- GitHub'da yopiq repo bilan sinxron.
- Barcha commitlar noreply manzil bilan yozilgan.

**Tekshiruvlar:**
- Jest: 208/208.
- e2e: 178/178.
- tsc strict, lint: xatosiz.
- expo-doctor: 20/20.

**Kod hajmi:**
- 43 ta ekran.
- 9 ta xususiyat papkasi.
- 27 ta AI amali.

**15 moduldan:**
- 0 tasi to‘liq tayyor.
- 13 tasi qisman bor (asos tayyor).
- 2 tasi butunlay yangi: Lecture Recorder va Life OS.

Demak, ishning katta qismi **noldan yaratish emas, balki mavjudini kengaytirish va birlashtirish**.

### Takrorlanish xavfi bor joylar
Bu joylarda yangi funksiyani qayta yozmaslik kerak:

| Yangi modul | Allaqachon bor | Qaror |
|---|---|---|
| Daily Briefing | Bosh sahifa, `get_day_overview`, AI reja | Bitta `buildBriefing()` sof funksiyasi. Bosh sahifa va AI ham shuni ishlatadi |
| Second Brain | **Ikkita hujjat tizimi**: `documents` (konspekt, fayl) va `studyCenter` (PDF/DOCX) | Bitta «Bilimlar» ombori. Migratsiya ma’lumotni saqlagan holda bajariladi. Bu **katta o‘zgarish, alohida tasdiq** kerak |
| Learning Path | Imtihonga tayyorgarlik (`prepPlan`) | Umumiy «o‘quv rejasi» motori. Imtihon bu uning bir turi bo‘ladi |
| University Hub | O‘quv markazi → Akademik (baho, GPA, kredit, davomat) | Kengaytiriladi: semestr, ON/YN og‘irligi |
| Smart Scanner | O‘quv markazidagi rasm OCR, chek, chatdagi rasm | Bitta skaner ekrani. Natija mavjud joylarga yuboriladi |
| Life OS → maqsadlar | Jamg‘arma maqsadi, AI xotirasidagi «maqsad» | Umumiy `goals` moduli. Moliyaviy maqsad shu modulga bog‘lanadi |
| Productivity → odatlar | yo‘q | Life OS bilan **bitta** odatlar moduli |
| Finance Pro | Moliya 2.0 | Faqat hamyonlar, o‘tkazmalar, obunalar va prognoz qo‘shiladi |

### Texnik bog‘liqliklar
Quyidagi ro‘yxatda chapdagi narsa o‘ngdagi uchun asos bo‘ladi:
```
Ruxsatlar markazi ─┬─> Agent 2.0 ─> barcha yangi AI amallari
                   ├─> Daily Briefing (moliya qismi)
                   └─> Life OS (sog'liq qismi)
Qidiruv indeksi ───┬─> Smart Search ─> Second Brain (backlink, RAG)
                   └─> Agent (hujjat qidirish)
Maqsadlar moduli ──┬─> Productivity, Life OS, Daily Briefing
                   └─> Learning Path
Bosh sahifa tartibi (Personalization) ─> yangi modullarni joylashtirish
Development build ─> widget, kalendar, Quick Actions, fonda audio, perspektiva
```

## 2. Bepul va pullik — ajratish

| Narsa | Narx | Holat |
|---|---|---|
| Expo Go, Expo SDK, kutubxonalar | Bepul | Ishlatilmoqda |
| Gemini API (foydalanuvchining kaliti, bepul tarif) | Bepul (kunlik limit bor). Google yuborilgan matndan foydalanishi mumkin | Ishlatilmoqda |
| EAS Build bepul tarifi | Bepul, lekin navbat va oylik build soni cheklangan | Tasdiqingiz bilan |
| Android telefonga development build (APK) | Bepul | Tasdiqingiz bilan |
| iPhone'ga development build | **Apple Developer Program, yillik pullik** | Faqat siz qaror qilasiz |
| Play Market'ga nashr | **Bir martalik to‘lov** | Rejada yo‘q |
| OpenAI, Anthropic Claude, Perplexity API | **Pullik** (tokenga qarab). Plus/Pro obunasi API emas | Ulanmaydi. Faqat «ulanmagan» deb ko‘rsatiladi |
| Semantik qidiruv uchun embedding | Gemini bepul tarifida bor, limitli | Keyinroq, ruxsat bilan |
| Backend / AI Gateway / Supabase | Bepul tarif bor, lekin server va login kerak | Faqat reja |
| HEMIS | Rasmiy ochiq API tasdiqlanmagan | Qilinmaydi |

## 3. Expo Go va development build

**Expo Go'da ishlaydi.** Shuning uchun 1–7-bosqichlarni to‘liq Expo Go'da sinash mumkin:
- audio yozish (ekran yoqilgan holda);
- kamera, OCR, PDF yaratish;
- mahalliy eslatmalar;
- `.ics` fayllar;
- deep link;
- haptic;
- barcha mantiq.

**Development build talab qiladi.** Bu 8-bosqich, avval tasdiq olinadi:
- `expo-widgets` (Home va Lock Screen widgetlari);
- `expo-calendar` (SDK 58'da Expo Go'da yo‘q);
- Quick Actions;
- App Intents (Shortcuts);
- boshqa ilovadan ulashish orqali qabul qilish;
- fonda audio yozish;
- avtomatik perspektiva tuzatuvchi skaner;
- telefon ichida ovozdan matn.

## 4. Bosqichlar (ustuvorlik tartibida)

Tartibning sababi: avval boshqa modullar suyanadigan **poydevor**, keyin eng ko‘p kundalik foyda beradiganlar, eng oxirida native va tashqi xizmat talab qiladiganlar.

| Bosqich | Nima | Modullar | Hajm | Build |
|---|---|---|---|---|
| **0** | Audit va hujjatlar | — | ✅ tugadi | — |
| **1** ✅ | **Poydevor:** Maxfiylik markazi va AI ruxsat darajalari, universal qidiruv 2.0, Bosh sahifa va AI shaxsiylashtirish | 7 (qism), 12, 13, 15 (qism) | O‘rta | Go |
| **2** ✅ | **Kundalik foyda:** Daily Briefing (ertalab/kechqurun), maqsadlar, odatlar va streak, Eisenhower, haftalik statistika | 1, 9, 10 (qism) | O‘rta | Go |
| **3** ✅ | **Second Brain:** ikki hujjat tizimi ko‘chirishsiz bitta ko‘rinishga jamlandi (ma’lumot yo‘qolish xavfi yo‘q — alohida tasdiq kerak bo‘lmadi), teglar, papkalar, `[[havola]]`, backlinks, graf, baza bo‘yicha manbali AI | 2 | Katta | Go |
| **4** ✅ | **Akademik:** University Hub (semestr, ON/YN, mustaqil ta’lim) va Learning Path | 5, 6 | O‘rta | Go |
| **5** ✅ | **Kamera va ovoz:** Smart Scanner (ko‘p sahifa, PDF, AI rejimlari) va Lecture Recorder (yozish, Gemini orqali matn, konspekt) | 3, 4 | Katta | Go |
| **6** | **Moliya Pro va Life OS:** hamyonlar, o‘tkazmalar, obunalar, prognoz; Life OS modullari | 10, 11 | O‘rta | Go |
| **7** | **Agent 2.0 va Multi AI:** amal rejasini ko‘rsatish, natijani tekshirish, yangi modullar amallari, AI rejimlari, model jadvali, Gateway rejasi | 7, 8 | O‘rta | Go |
| **8** | **Native integratsiyalar:** widgetlar, tizim kalendari, Quick Actions, Shortcuts, ulashish orqali qabul qilish, fonda yozish | 14 | Katta | **DB**, tasdiq kerak |
| **9** | **Yakuniy sayqal:** PIN, `FlatList`, skeleton, haptic, ishlash tezligi, to‘liq regressiya, qurilma sinovi | 15 | O‘rta | Go + DB |

### Bosqich 1: tasdiq uchun batafsil reja
1. **Maxfiylik markazi** (`/maxfiylik`). Bitta ekranda quyidagilar ko‘rinadi va boshqariladi:
   - hujjat, moliya, xotira, sog‘liq ruxsatlari;
   - AI agent darajalari: o‘qish, yaratish, tahrir, o‘chirish, moliya;
   - har AI so‘rovida nima yuborilishi.

   Mavjud ruxsatlar store migratsiyasi bilan ko‘chiriladi. Hozirgi xatti-harakat o‘zgarmaydi.
2. **Agent ruxsatlari.** Har bir amalga `level` beriladi (`read | create | edit | delete | finance`). Ruxsat o‘chiq bo‘lsa, amal AI'ga umuman berilmaydi. O‘chirish amallari doim tasdiq so‘raydi.
3. **Universal qidiruv 2.0**:
   - qo‘shiladigan manbalar: O‘quv markazi hujjatlari, testlar, kartochkalar, AI suhbatlari, kalendar rejalari, qarz va jamg‘arma;
   - qidiruv tarixi, turi va sana bo‘yicha filtr;
   - harflar: `x/h` va kirill → lotin;
   - natijadan aniq yozuvga o‘tish.

   Qidiruv indeksi qatlami (`lib/searchIndex.ts`) keyinchalik semantik qidiruvga almashtirilishi mumkin bo‘ladi.
4. **Shaxsiylashtirish**:
   - aksent rang (4 ta to‘plam, har biri kontrast testidan o‘tadi);
   - ilova ichida shrift o‘lchami (90–130%);
   - Bosh sahifa kartochkalarini yashirish va tartiblash;
   - AI nomi, avatari (mavjud robot + 3 variant), javob uslubi (qisqa yoki batafsil, rasmiy yoki do‘stona).

**Qabul qilish mezonlari:**
- Eski ma’lumot va sozlamalar saqlanadi (migratsiya testi).
- O‘chiq ruxsatdagi amal AI so‘roviga kirmaydi (test).
- Qidiruv «toshkent», «Тошкент» va «toshkent'» uchun bir xil natija beradi.
- Har aksent rang ikkala rejimda WCAG ≥ 4.5.
- 130% shriftda pastki menyu yozuvlari kesilmaydi.
- Barcha eski testlar o‘tadi.

## 5. Kelajakdagi ommaviy versiya (hozir qilinmaydi)

- **AI Gateway** (Supabase Edge Functions yoki Cloudflare Workers):
  - foydalanuvchi kaliti o‘rniga server kaliti;
  - har foydalanuvchiga limit;
  - xavfsiz loglash;
  - pullik modellarni markaziy yoqish.
- Ixtiyoriy login va bulutli sinxron (`lib/sync.ts` interfeysi tayyor).
- Do‘konga chiqishdan oldin quyidagilar kerak bo‘ladi:
  - maxfiylik siyosati;
  - App Store'ning «AI ma’lumot ulashish» oshkor qilish talablari;
  - Play Data Safety formasi.
