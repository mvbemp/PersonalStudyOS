# Funksiyalar holati — Personal Study OS 3.0 auditi

Sana: 2026-yil 30-noyabr · Asos: `main` (ec193a9), Personal Study OS 2.0 · Expo SDK 58

**Belgilar:**
- ✅ **Mavjud**: ishlaydi va testlangan.
- 🟡 **Qisman mavjud**: asos bor, lekin kengaytirish kerak.
- 🔨 **Yaratilishi kerak**: hozir yo‘q.
- 📱 **Sinov talab qiladi**: kod bor, lekin telefonda tekshirilmagan.
- 🌐 **Tashqi xizmat talab qiladi**: AI, build yoki pullik hisob kerak.

**Build talabi:**
- **Go**: Expo Go'da ishlaydi.
- **DB**: development build kerak (native kod, avval tasdiq olinadi).

## Qisqa xulosa

| # | Modul | Holat | Mavjud asos | Asosiy yetishmayotgan qism | Build |
|---|---|---|---|---|---|
| 1 | AI Daily Briefing | 🟡 | Bosh sahifa (bugungi darslar, vazifalar, imtihon), `get_day_overview`, AI kunlik reja, bo‘sh vaqtlar | Ertalabki/kechki hisobot ekrani, kechki tahlil, belgilangan vaqtdagi eslatma | Go |
| 2 | Second Brain | 🟡 | Konspektlar, fayllar, O‘quv markazi hujjatlari, manbali savol-javob (IDF qidiruv) | Teglar, papkalar, sevimlilar, `[[havolalar]]`, backlinks, graf, butun baza bo‘yicha AI javob | Go |
| 3 | AI Lecture Recorder | 🔨 | Gemini fayl tahlili, kartochka va test generatori | Audio yozish, pleyer, ovozdan matn, vaqt belgilari | Go (oldingi rejim) / DB (fonda yozish) |
| 4 | AI Smart Scanner | 🟡 | Kamera/galereya, kesish/aylantirish (`expo-image-manipulator`), rasm OCR, chek o‘qish, chatda rasm tahlili, `pdf-lib` | Ko‘p sahifali skan, PDF yaratish, AI rejimlari (yechish, tekshirish, tarjima) | Go / DB (perspektiva) |
| 5 | AI Learning Path | 🟡 | Imtihonga tayyorgarlik: diagnostika, zaif mavzular, bo‘sh vaqtga reja | Har qanday mavzu uchun yo‘l xaritasi, haftalik bosqichlar, ortda qolganda qayta moslash | Go |
| 6 | University Hub | 🟡 | Baholar, sozlanadigan GPA shkalalari, kreditlar, davomat, imtihonlar, dars xonasi va o‘qituvchi | O‘quv yili va semestrlar, ON/YN og‘irliklari, mustaqil ta’lim, semestr GPA | Go |
| 7 | AI Personal Agent | 🟡 | 27 ta amal, tasdiq, takror himoyasi, amallar tarixi, «Bekor qilish», ishonchsiz matn qoidasi | Ruxsat darajalari (o‘qish/yaratish/tahrir/o‘chirish), reja ko‘rsatish, natijani tekshirish, maqsad/eslatma amallari | Go |
| 8 | Multi AI Engine | 🟡 | Provayder interfeysi, Gemini ulangan, OpenAI/Claude/Perplexity «ulanmagan», Auto Mode | Rejimlar (tezkor, chuqur…), model imkoniyatlari va limitlari jadvali, AI Gateway rejasi | Go · 🌐 |
| 9 | Productivity Center | 🟡 | Pomodoro (tugash vaqtiga asoslangan), fokus statistikasi, kalendar rejalari | Odatlar, streak, Eisenhower, kunlik va haftalik maqsad, AI samaradorlik tahlili | Go |
| 10 | Life OS | 🔨 | AI xotirasidagi «maqsad», moliyaviy jamg‘arma maqsadi | Hamma modullar (ixtiyoriy, yoqib-o‘chiriladi) | Go |
| 11 | Smart Finance Pro | 🟡 | Moliya 2.0: byudjet, limitlar, jamg‘arma, qarz, takroriy to‘lovlar, kalendar, CSV, chek, AI tahlil | Hamyonlar/hisoblar, o‘tkazmalar, obunalar, prognoz | Go |
| 12 | Smart Search | ✅ (Bosqich 1) | Darslar, vazifalar, moliya, konspektlar, fayllar; `‘ ’ ʻ` belgilarini bir xil ko‘radi | AI suhbatlari, O‘quv markazi, kalendar, maqsadlar; tarix, filtr, sana; aniq yozuvga o‘tish | Go |
| 13 | Personalization | ✅ (Bosqich 1) | Tizim/yorug‘/qorong‘i rejim, ism, AI tili, AI modeli | Aksent rang, shrift o‘lchami, bosh sahifa tartibi, AI nomi/avatari/uslubi | Go |
| 14 | Smart Integrations | 🟡 | Hujjat import, tizim orqali ulashish, deep link sxemasi `personalstudyos://`, mahalliy eslatmalar | `.ics` import/eksport, tizim kalendari, widgetlar, Quick Actions, Shortcuts, «ulashish orqali qabul qilish» | Go (.ics) / **DB** (qolgani) |
| 15 | Security, Backup & Performance | 🟡 | Face ID/barmoq izi, avtomatik qayta qulf, SecureStore, SQLite, shifrlangan zaxira, tiklashdan oldin tekshiruv | PIN-kod, qulflash vaqtini sozlash, Maxfiylik markazi, katta ro‘yxatlar (`FlatList` yo‘q), skeleton kam ishlatilgan | Go · 📱 |

## Batafsil — modul bo‘yicha

### 1. AI Daily Briefing
| Funksiya | Holat | Izoh |
|---|---|---|
| Bugungi darslar, eng yaqin dars | ✅ | Bosh sahifa |
| Bugungi va muddati o‘tgan vazifalar | ✅ | Bosh sahifa, `get_day_overview` |
| Yaqin imtihonlar | ✅ | Bosh sahifa va O‘quv markazi |
| Bo‘sh vaqtlar | ✅ | `freeSlotsFor` |
| AI kunlik reja | ✅ | Reja → AI reja |
| Kunlik maqsadlar | 🔨 | 9-modul bilan birga |
| Moliyaviy holat (ruxsat bilan) | 🟡 | Hisob bor, hisobotga qo‘shilmagan |
| Kechki hisobot: bajarilgan/qolgan, o‘qish vaqti, xarajat | 🟡 | Ma’lumot bor (vazifalar, Pomodoro, moliya), hisobot ekrani yo‘q |
| Belgilangan vaqtdagi eslatma | 🔨 | Mahalliy bildirishnoma (mavjud tizim) |
| AI'siz mahalliy hisobot | 🔨 | Sof funksiya, AI faqat qo‘shimcha matn uchun |

### 2. Second Brain
| Funksiya | Holat | Izoh |
|---|---|---|
| Konspektlar, hujjatlar, fanlar | ✅ | **Diqqat:** ikkita alohida hujjat tizimi bor: `features/documents` (konspekt va fayl) va `studyCenter` (PDF/DOCX). Birlashtirish rejalashtiriladi |
| G‘oyalar, kitoblar, havolalar | 🔨 | Konspekt turlari sifatida |
| Teglar, papkalar, sevimlilar | 🔨 | |
| `[[Ichki havola]]` va backlinks | 🔨 | |
| Bilimlar xaritasi (graf) | 🔨 | `react-native-svg` mavjud |
| Mahalliy qidiruv | 🟡 | `textSearch` (IDF), hozir faqat bitta hujjat ichida ishlaydi |
| Butun baza bo‘yicha AI javob va manbalar | 🔨 | Faqat tegishli bo‘laklar yuboriladi |
| O‘xshash mavzular, takroriy ma’lumot | 🔨 | Avval mahalliy (so‘z o‘xshashligi), keyin AI |
| Semantik qidiruv / RAG | 🌐 | Arxitektura tayyorlanadi; embedding API ruxsat bilan |

### 3. AI Lecture Recorder
| Funksiya | Holat | Izoh |
|---|---|---|
| Audio yozish, pauza va davom ettirish | 🔨 | `expo-audio` Expo Go'da bor |
| Ekran o‘chganda yoki fonda yozish | 🔨 · DB | `enableBackgroundRecording` faqat development build'da; Android'da doimiy bildirishnoma chiqadi |
| Tarix, fan bo‘yicha saqlash, pleyer | 🔨 | Fayllar `Documents/audio` papkasida, zaxiraga kiradi |
| Ovozdan matn (o‘zbek/rus/ingliz) | 🔨 · 🌐 | Expo'da o‘z modul yo‘q. **Variant A:** Gemini audio (Expo Go, bepul tarif, audio Google'ga yuboriladi, tasdiq bilan). **Variant B:** telefon ichidagi tanib olish (uchinchi tomon modul, DB; o‘zbek tili sifati noma’lum) |
| Vaqt belgilari | 🔨 | Gemini'dan `[mm:ss]` segmentlari so‘raladi va tekshiriladi |
| Konspekt, tushunchalar, formulalar, test, kartochka | 🟡 | O‘quv markazidagi generatorlar qayta ishlatiladi |
| Boshqalarning roziligi haqida eslatma | 🔨 | Birinchi yozuvdan oldin majburiy |
| Hajm va xarajat cheklovi | 🔨 | Daqiqa va MB chegarasi, qismlarga bo‘lish |

### 4. AI Smart Scanner
| Funksiya | Holat | Izoh |
|---|---|---|
| Kamera, galereya | ✅ | `expo-image-picker` |
| Kesish, aylantirish | 🟡 | `expo-image-manipulator` bor, skaner ekrani yo‘q |
| Bir nechta sahifa | 🔨 | |
| Perspektivani tuzatish | 🔨 · DB | Expo modul yo‘q; ML Kit / VisionKit skaner plaginlari development build talab qiladi. Expo Go'da qo‘lda kesish bilan almashtiriladi |
| Sifatni yaxshilash | 🟡 | O‘lcham va siqish bor; kontrast filtri cheklangan |
| OCR | ✅ | Gemini (O‘quv markazi, rasm hujjati) |
| PDF yaratish | 🔨 | `pdf-lib` mavjud, rasmdan PDF |
| Qo‘lyozma, formula, jadval | 🟡 | Gemini qila oladi, maxsus rejim yo‘q |
| AI rejimlari: yechish, tushuntirish, tekshirish, tarjima, konspekt, test | 🟡 | Chat va O‘quv markazida bor, skanerga ulanmagan |
| Sifatsiz rasm haqida ogohlantirish | 🔨 | AI javobida `quality` maydoni + oddiy o‘lcham tekshiruvi |

### 5. AI Learning Path
| Funksiya | Holat | Izoh |
|---|---|---|
| Mavzu, daraja, maqsad, muddat, kunlik vaqt | 🔨 | Forma |
| Yo‘l xaritasi, haftalik mavzular, kunlik vazifalar | 🟡 | `prepPlan` algoritmi (imtihon uchun) qayta ishlatiladi |
| Nazorat testlari, takrorlash | 🟡 | AI test va SM-2 kartochkalar |
| Progress, ortda qolganda qayta moslash | 🔨 | |
| Smart Planner bilan integratsiya | 🟡 | Imtihon rejasi allaqachon kalendarga yoziladi |

### 6. University Hub
| Funksiya | Holat | Izoh |
|---|---|---|
| Fanlar, kreditlar, baholar, GPA kalkulyatori | ✅ | `lib/gpa.ts`, sozlanadigan shkala, testlangan |
| Davomat | ✅ | |
| O‘qituvchi, xona | ✅ | Dars jadvalida |
| Imtihon sanalari | ✅ | Vazifa turi «imtihon» |
| O‘quv yili, semestrlar | 🔨 | Hozir baholar semestrsiz |
| Oraliq/yakuniy nazorat, mustaqil ta’lim | 🟡 | Baho turlari bor, og‘irlik qoidasi yo‘q |
| Akademik statistika | ✅ | Akademik ekran |
| HEMIS | 🌐 | Rasmiy ochiq API tasdiqlanmagan, integratsiya **qilinmaydi**. Faqat import interfeysi uchun joy qoldiriladi |

### 7. AI Personal Agent
| Funksiya | Holat | Izoh |
|---|---|---|
| Jadval, vazifa, kalendar, konspekt, moliya, imtihon rejasi, kunlik reja | ✅ | 27 ta amal |
| Hujjatlarni qidirish | ✅ | `search_study_document`, `search_notes` |
| Eslatma yaratish | 🟡 | Dars/vazifa/reja orqali bilvosita |
| Maqsadlar, statistik hisobot | 🟡 | Faqat moliya va akademik hisobot bor |
| Ketma-ket amallar | ✅ | 6 ta aylanishgacha |
| Muhim amalda tasdiq | ✅ | |
| Ruxsat darajalari | ✅ | Bosqich 1: o‘qish / yaratish / tahrir / o‘chirish / moliya |
| Amal rejasini ko‘rsatish, natijani tekshirish | 🔨 | |
| Tarix, takror himoyasi, Undo | ✅ | |

### 8. Multi AI Engine
| Funksiya | Holat | Izoh |
|---|---|---|
| Yagona provayder interfeysi | ✅ | `AIProvider` |
| Gemini | ✅ 🌐 | Bepul tarif, foydalanuvchining kaliti |
| OpenAI, Claude, Perplexity | 🟡 🌐 | Ro‘yxatda «ulanmagan». Ularning API'si **pullik**; ChatGPT Plus yoki Claude Pro obunasi API kalitini bermaydi |
| Auto Mode | ✅ | Faqat ulangan modellar orasidan tanlaydi |
| Rejimlar (tezkor, chuqur tahlil, internet, rasm, hujjat) | 🟡 | Ichida bor (model tanlash qoidasi), foydalanuvchi tanlay olmaydi |
| Imkoniyat, narx, limit, holat jadvali | 🔨 | |
| SecureStore'da kalitlar | ✅ | Hozir bitta kalit |
| AI Gateway (backend) | 🔨 | Faqat reja (`ARCHITECTURE.md`), ommaviy versiya uchun |

### 9. Productivity Center
| Funksiya | Holat | Izoh |
|---|---|---|
| Pomodoro, tanaffus, fon rejimida to‘g‘ri vaqt | ✅ | `endsAt` asosida |
| O‘qish sessiyalari va statistika | ✅ | `focus/stats.ts`, Statistika ekrani |
| Focus Mode (chalg‘ituvchilarsiz ekran) | 🟡 | Pomodoro ekrani. Tizim «Fokus» rejimini boshqarib bo‘lmaydi |
| Time Blocking | 🟡 | Kalendar rejalari |
| Kunlik va haftalik maqsad | 🔨 | |
| Odatlar va streak | 🔨 | |
| Eisenhower matritsasi | 🔨 | Vazifada `priority` bor, `urgent/important` yo‘q |
| AI tahlili (eng samarali vaqt, kam vaqt ajratilgan fan, kechiktirilgan vazifalar) | 🔨 | Avval mahalliy hisob, keyin AI matni |

### 10. Life OS
Hamma funksiyalar 🔨: maqsadlar, odatlar (9-modul bilan umumiy), kundalik, g‘oyalar (2-modul bilan umumiy), xaridlar, kitoblar, sport, suv eslatmasi, uyqu, loyihalar, muhim sanalar.
- Har bir modul sozlamalarda yoqiladi yoki o‘chiriladi.
- Sog‘liq ma’lumotlari (sport, suv, uyqu) AI'ga faqat alohida ruxsat bilan yuboriladi. Tibbiy maslahat berilmaydi.

### 11. Smart Finance Pro
| Funksiya | Holat |
|---|---|
| Daromad/xarajat, byudjet, limitlar, jamg‘arma, qarz, takroriy to‘lov, kalendar, chek, CSV, grafiklar, AI kategoriya va tahlil | ✅ (2.0) |
| Bir nechta hamyon (naqd, karta) | 🔨 |
| Hisoblar orasida o‘tkazma | 🔨. O‘tkazma daromad yoki xarajat sifatida **hisoblanmaydi** |
| Obunalar nazorati | 🟡 (takroriy to‘lovlar asosida) |
| Prognoz | 🔨 (mahalliy: takroriy to‘lovlar va o‘rtacha xarajat; AI matni «taxmin» deb belgilanadi) |
| Bank integratsiyasi | ❌ Qilinmaydi (bank paroli saqlanmaydi) |

### 12. Smart Search
| Funksiya | Holat |
|---|---|
| Darslar, vazifalar, moliya, konspektlar, fayllar | ✅ |
| AI suhbatlari, O‘quv markazi, kalendar, maqsadlar | ✅ |
| Tarix, filtr, sana | ✅ · teglar — Bosqich 3 |
| `o‘ / o' / oʻ / o`` bir xil | ✅ |
| `x/h`, kirill ↔ lotin | ✅ |
| Natijadan aniq yozuvga o‘tish | ✅ (jamg‘arma/qarz — ro‘yxat ekraniga) |
| Semantik qidiruv uchun interfeys | 🟡 (`buildSearchIndex`/`querySearch` — dvigatel almashtiriladi) |

### 13. Personalization
| Funksiya | Holat |
|---|---|
| Dark/Light/System | ✅ |
| Aksent rang | ✅ (4 to‘plam, kontrast testi) |
| Shrift o‘lchami | ✅ (90–130%) |
| Bosh sahifa kartochkalari: tartib, yashirish | ✅ |
| AI nomi, avatari, javob uslubi, qisqa yoki batafsil | ✅ |
| Bildirishnomalar sozlamasi | ✅ |

### 14. Smart Integrations
| Funksiya | Holat | Build |
|---|---|---|
| PDF/hujjat import | ✅ | Go |
| Ilovadan ulashish | ✅ | Go |
| Deep link (`personalstudyos://…`) | 🟡 Sxema bor, sahifalar xaritasi yo‘q | Go |
| `.ics` import/eksport | 🔨 | Go (sof JS) |
| Apple/Android kalendari | 🔨 | **DB** (`expo-calendar` SDK 58'da Expo Go'da yo‘q) |
| Boshqa ilovadan «ulashish» orqali qabul qilish | 🔨 | **DB** |
| Quick Actions (ikonkani bosib turish) | 🔨 | **DB** |
| Home Screen va Lock Screen widgetlari | 🔨 | **DB** (`expo-widgets`, iOS + Android) |
| Apple Shortcuts / App Intents | 🔨 | **DB**, faqat iOS |
| Mahalliy bildirishnomalar | ✅ | Go |

### 15. Security, Backup & Performance
| Funksiya | Holat |
|---|---|
| Face ID, Touch ID, Android biometriya | ✅ 📱 |
| PIN-kod | 🔨 (PBKDF2 xesh + urinishlar chegarasi, SecureStore) |
| Avtomatik qulflash | ✅ (vaqti qat’iy). Sozlanadigan vaqt 🔨 |
| API kalit SecureStore'da, zaxiraga kirmaydi | ✅ |
| AI ruxsatlari | ✅ (Maxfiylik markazida jamlangan + so‘rovlar jurnali) |
| Maxfiylik markazi (hamma ruxsat bir joyda) | ✅ (Bosqich 1) |
| SQLite, xavfsiz migratsiya | ✅ 📱 |
| Shifrlangan zaxira, tiklash, buzilgan fayldan himoya | ✅ |
| Bulutga tayyorlik | ✅ (interfeys, o‘chiq) |
| Katta ro‘yxatlar | 🔨: barcha ekranlar `ScrollView` ishlatadi (`FlatList` 0 ta). Tranzaksiyalar, suhbatlar va kartochkalar ko‘payganda sekinlashadi |
| Lazy loading | 🟡 (`pdf-lib` faqat kerak bo‘lganda yuklanadi) |
| Skeleton loading | 🟡 (`ui/Skeleton.tsx` bor, 2 ta joyda ishlatiladi; ko‘p joyda `ActivityIndicator`) |
| Haptic feedback | 🟡 (1 ta faylda) |
| Timeout, bekor qilish, 429, internet uzilishi | ✅ |
| Unit, integratsiya, UI va AI amal testlari | ✅ (208 Jest + 178 e2e) |
| Qurilmada sinov | 📱 |
