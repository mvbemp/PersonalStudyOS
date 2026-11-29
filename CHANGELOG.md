# O‘zgarishlar tarixi

Format: [Keep a Changelog](https://keepachangelog.com/) uslubida, sanalar — 2026 yil.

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
