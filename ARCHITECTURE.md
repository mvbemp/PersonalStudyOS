# Arxitektura — Personal Study OS 2.0

## 1. Umumiy ko‘rinish

```
┌──────────────── Ekranlar (src/app — Expo Router) ────────────────┐
│ (tabs): Bosh · Reja · AI · Moliya · Profil   + Stack ekranlari    │
└──────────────┬───────────────────────────────────────┬───────────┘
               │ hook'lar (useShallow selektorlar)     │
┌──────────────▼────────── Xususiyatlar (src/features) ▼───────────┐
│ schedule · study · planner · finance · documents · focus         │
│ ai (agent, tools, providers, memory) · studyCenter · settings    │
│   har biri: types.ts · store.ts (zustand) · sof mantiq (testlanadi)│
└──────────────┬───────────────────────────────────────┬───────────┘
               │ persist (versiya + migratsiya)        │ AI so'rovlari
┌──────────────▼──────── src/lib ─────────┐   ┌────────▼───────────┐
│ storage.ts → storageEngine (SQLite/Async)│   │ providers/gemini   │
│ backup.ts / backupFormat.ts · sync.ts    │   │ request.ts (limit) │
│ markdown · latex · docx · srs · gpa ...  │   └────────────────────┘
└──────────────────────────────────────────┘
```

- **Qoida:** `src/app` da faqat ekranlar; mantiq `src/features/*` va `src/lib` da, iloji boricha **sof funksiya** (ekransiz, Jest bilan testlanadi).
- **Ranglar** faqat `src/theme/palette.ts` da (yorug‘ va qorong‘i to‘plam, WCAG kontrast testi).
- **Native papkalar** (`ios/`, `android/`) yo‘q — Continuous Native Generation; sozlamalar `app.json` va config plugin’larda.

## 2. Ma’lumotlarni saqlash

| Qatlam | Fayl | Vazifa |
|---|---|---|
| Store’lar | `features/*/store.ts` | zustand + `persistOptions({ name, version, migrations })` |
| Versiyalash | `lib/persist.ts` | `runMigrations` 1→2→3…; xato bo‘lsa asl ma’lumot `pso.xavfsiz-nusxa.*` ga |
| Ombor adapteri | `lib/storage.ts` | dvigatel tanlash, 400 ms kechiktirilgan yozish, buzilgan JSON’ni qutqarish |
| Dvigatellar | `lib/storageEngine.ts` | **SQLite** (telefon) / AsyncStorage (brauzer, zaxira yo‘l) |
| Migratsiya | `lib/storageMigration.ts` | AsyncStorage → SQLite |
| Katta fayllar | `Documents/hujjatlar`, `chat-rasmlar`, `oquv-matn` | PDF, rasmlar, ajratilgan matn (AsyncStorage’ning ~6 MB chegarasi sababli) |

**SQLite sxemasi** (`personal-study-os.db`):
```sql
kv         (key TEXT PRIMARY KEY, value TEXT, updated_at INTEGER, rev INTEGER)  -- bo'lim = JSON hujjat
kv_deleted (key TEXT PRIMARY KEY, deleted_at INTEGER)                            -- o'chirilganlar (sinxron uchun)
meta       (key TEXT PRIMARY KEY, value TEXT)                                    -- migratsiya belgisi, qurilma id
```

**Migratsiya (birinchi ishga tushishda, bir marta):** 1) barcha `pso.*` yozuvlarining zaxira fayli `Documents/zaxira/migratsiya-oldidan-*.json`; zaxira saqlanmasa — migratsiya yo‘q. 2) Har yozuv nusxalanadi va qayta o‘qib solishtiriladi. 3) Bitta farq — SQLite’dagi nusxalar o‘chiriladi, ilova AsyncStorage’da qoladi (keyingi safar yana uriniladi). 4) Muvaffaqiyat — `meta` belgisi; AsyncStorage’dagi asl nusxa **o‘chirilmaydi**. Favqulodda: Sozlamalar → «Eski omborga qaytish» (joriy ma’lumot AsyncStorage’ga ko‘chadi).

**Nega to‘liq relyatsion jadvallar emas?** Foydalanuvchi bilan kelishilgan: hozircha xavfi eng kam yo‘l — har bo‘lim bitta JSON hujjat (store kodi o‘zgarmaydi). Keyingi bosqichda katta bo‘limlar (tranzaksiyalar, suhbatlar) alohida jadvallarga ajratiladi.

## 3. Zaxira (backup) formati

- **ZIP:** `manifest.json` (`format: 2`, bo‘limlar, `checksum = sha256(sections)`, fayllar ro‘yxati + sha256) va `files/<papka>/<nom>`.
- **Shifrlangan:** `PSOENC1\n` + sarlavha (`PBKDF2-SHA256`, 120 000 takror, tasodifiy salt/nonce) + AES-256-GCM (sarlavha AAD sifatida himoyalangan). Kutubxonalar: `@noble/hashes`, `@noble/ciphers` (audit qilingan, sof JS), tasodifiy baytlar — `expo-crypto`.
- **Tiklashdan oldin:** ilova nomi, format va har bo‘lim versiyasi (yangiroq bo‘lsa — rad), nazorat summasi, fayl yo‘llari (faqat ruxsat etilgan papkalar — *zip-slip* himoyasi), har fayl hajmi va sha256. So‘ng tarkib ko‘rsatiladi → tasdiq → joriy holatning avtomatik nusxasi → tiklash → fayl havolalari yangi telefonning papkasiga moslanadi.
- **API kalit** zaxiraga hech qachon kirmaydi: kalit SecureStore’da, zaxiraga faqat ro‘yxatdagi bo‘limlar olinadi va kalit izi topilsa eksport to‘xtaydi.

## 4. AI arxitekturasi

- **Provayderlar** (`features/ai/providers`): `AIProvider` interfeysi (`start`, `round` — streaming, `addToolResults`, `generateJson`). Gemini — ulangan; OpenAI, Claude, Perplexity — ro‘yxatda, lekin «ulanmagan» (pullik, ruxsatsiz yoqilmaydi). `resolveModel` — Auto Mode qoidalari.
- **Agent** (`agent.ts`): tarixni byudjet bo‘yicha qisqartirish, aloqador xotira, ko‘pi bilan 6 aylanish, 404 → zaxira model, 429 → kutish.
- **Amallar** (`tools.ts` + `studyCenter/agentTools.ts`): qat’iy JSON-sxema tekshiruvi (noma’lum maydon, tur, uzunlik), muhim amallarda tasdiq, «ishonchsiz matn» qoidasi (hujjat/izoh o‘qilgandan keyin har qanday o‘zgartirish — faqat tasdiq bilan), takror himoyasi, amallar tarixi, «Bekor qilish».
- **Tuzilgan so‘rovlar** (`request.ts` → `aiJson`): O‘quv markazi va Moliya uchun — limit, model, zaxira model, 429.
- **Ruxsatlar:** hujjat — har hujjatga alohida; moliya — alohida bitta ruxsat (chatdagi AI ham so‘raydi); xotira — yoqish va har yozuvga.

## 5. AI O‘quv markazi oqimi

```
Fayl → turi/hajmi tekshiruvi → (DOCX/TXT: telefonda) | (PDF: pdf-lib bilan 8 betlik qismlar → Gemini OCR, javob sig'masa qism kichrayadi)
     → sahifalar Documents/oquv-matn/<id>.json → bo'laklash (textSearch) → savolga mos bo'laklar (IDF) → AI (manba #bet bilan)
```
Test/kartochka/konspekt natijalari qat’iy tekshiriladi (`validate.ts`). Imtihon rejasi — telefonda, bo‘sh vaqtlar bo‘yicha (`prepPlan.ts`), Smart Planner kalendariga saqlanadi.

## 6. Smart Finance

Summalar **butun so‘mda** (tiyinsiz) — kasr yaxlitlash xatosi yo‘q; har yozuv `isValidAmount` bilan tekshiriladi. Takrorlanuvchi to‘lovlar `FinanceSync` da (qoida, sana) juftligi bo‘yicha bir marta yoziladi. CSV — BOM bilan, formula in’ektsiyasidan himoyalangan. AI’ga oylik tahlilda yig‘ma raqamlar yuboriladi.

## 7. Supabase bilan sinxronizatsiya (reja — hozir O‘CHIQ)

`lib/sync.ts`: `getDeviceId`, `collectLocalChanges(since)` (kv + kv_deleted), `RemoteSync` interfeysi, ziddiyat qoidasi (yangirog‘i yutadi). Login va backend qo‘shilmagan.

Taklif etilgan server jadvali (birinchi bosqich — bo‘lim darajasida):
```sql
create table user_sections (
  user_id uuid references auth.users not null,
  key text not null,                 -- 'pso.study', 'pso.finance' ...
  value jsonb,                       -- null = o'chirilgan
  updated_at bigint not null,
  rev int not null,
  device_id text not null,
  primary key (user_id, key)
);
alter table user_sections enable row level security;
create policy "faqat o'zimniki" on user_sections using (auth.uid() = user_id) with check (auth.uid() = user_id);
```
Keyingi bosqich: katta bo‘limlarni yozuv darajasidagi jadvallarga ajratish, oxirgi sinxron vaqtini `meta` da saqlash, fayllar uchun Supabase Storage. API kalitlar va maxfiy kalitlar hech qachon serverga chiqmaydi.

## 8. Platforma cheklovlari

- Expo Go: SQLite, kriptografiya, ovoz (TTS), mahalliy eslatmalar, kamera ishlaydi. Push bildirishnoma, SQLCipher, ovozdan matnga — development build talab qiladi (ilovada ishlatilmaydi; ovozli kiritish uchun klaviatura diktovkasi tavsiya etiladi).
- Gemini: PDF ≤ 50 MB, ≤ 1000 bet; ilova chegarasi — 30 MB, 300 bet (telefon xotirasi va bepul kunlik limit uchun).
- iOS: ko‘pi bilan 64 rejalashtirilgan eslatma — ilova eng yaqin 60 tasini qo‘yadi.
