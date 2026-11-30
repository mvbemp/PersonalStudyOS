# Dizayn tizimi — Personal Study OS

Yagona manba: `src/theme/palette.ts`. Komponentlar `src/components/ui/` papkasida.
Bu hujjat hozirgi tizimni (2.0) va 3.0 uchun kengaytirish qoidalarini tavsiflaydi.

## 1. Tamoyillar

1. **Har ekran bitta vazifaga ega.** Ekran sarlavhasi shu vazifani aytadi.
2. **Minimalizm.** Bosh sahifada faqat bugungi kun uchun kerakli narsa turadi. 15 modulning hammasi Bosh sahifaga joylanmaydi.
3. **Rang ma’no beradi.** Ko‘k: asosiy amal. Binafsha: AI. Yashil, sariq, qizil: holat.
4. **Hamma uchun qulay.** Kontrast ≥ 4.5, tugma ≥ 44 pt, har bir belgida `accessibilityLabel`.
5. **Rang kodda yozilmaydi.** Faqat `colors.*` ishlatiladi. Kontrast testi har rangni tekshiradi.

## 2. Ranglar

| Kalit | Qorong‘i | Yorug‘ | Vazifa |
|---|---|---|---|
| `background` | `#0A0F1E` | `#F2F4F8` | Ekran foni (navy) |
| `surface` | `#121A2F` | `#FFFFFF` | Kartochka |
| `surfaceLight` | `#1A2440` | `#E9ECF3` | Chip, kirish maydoni |
| `border` | `#232F52` | `#DCE1EB` | Chegara |
| `text` / `textMuted` | `#F1F4FF` / `#97A2C3` | `#0B1220` / `#525D76` | Matn |
| `blue` | `#5B85FF` | `#2F5BEA` | Asosiy aksent |
| `violet` | `#9B6CFA` | `#6D3FE0` | AI aksenti |
| `green` / `amber` / `red` | holat | holat | Muvaffaqiyat / ogohlantirish / xato |
| `cyan` `pink` `lime` | qo‘shimcha | qo‘shimcha | Kategoriya va fan ohanglari (`Tone`) |

**3.0: aksent rang tanlash.**
- To‘plamlar: «Ko‘k-binafsha» (standart), «Zumrad», «Quyosh», «Pushti».
- Har to‘plam `blue` va `violet` o‘rnini egallovchi juftlikdan iborat va qorong‘i hamda yorug‘ rejim uchun alohida qiymatga ega.
- Har to‘plam `contrast.test.ts` ga qo‘shiladi. Testdan o‘tmagan to‘plam ilovaga kirmaydi.

## 3. Tipografiya

| Uslub | O‘lcham / qalinlik | Ishlatilishi |
|---|---|---|
| `largeTitle` | 32 / 800 | Tab ekran sarlavhasi |
| `title1` – `title3` | 26 / 21 / 19 | Bo‘lim sarlavhalari |
| `headline` | 17 / 600 | Kartochka sarlavhasi |
| `body` | 16 | Asosiy matn |
| `callout`, `subhead`, `footnote`, `caption` | 15 / 14 / 13 / 12 | Ikkinchi darajali matn |

**3.0: shrift o‘lchami.**
- Ilova ichida 90%, 100%, 115% va 130% tanlovi bo‘ladi. U tizim shrift o‘lchami bilan ko‘paytiriladi, lekin umumiy chegara 1.6.
- Pastki menyu yozuvi va raqamli ko‘rsatkichlar `maxFontSizeMultiplier` bilan cheklanadi.

## 4. Oraliq, burchak va o‘lcham

- **Oraliq** (`spacing`): `xs 4 · sm 8 · md 16 · lg 24 · xl 32`. Ekran chetidan 16 pt.
- **Burchak** (`radius`): `sm 10 · md 14 · lg 20 · xl 28`. Kartochkada `lg`, tugmada `md`.
- **Bosish maydoni:** kamida `MIN_TOUCH = 44`.
- **iPad:** kontent kengligi `CONTENT_MAX_WIDTH = 680`, `readableWidth`.

## 5. Komponentlar

| Komponent | Fayl | Holatlari |
|---|---|---|
| Button | `ui/Button.tsx` | asosiy / ikkinchi darajali / xavfli, yuklanmoqda, o‘chiq |
| Card, SectionTitle, Stat, ProgressBar, IconBadge, Notice | `ui/Blocks.tsx` | `tone`, foizga qarab rang (`toneForPercent`) |
| ListRow | `ui/ListRow.tsx` | ikonka, sarlavha, izoh, o‘ng qism |
| SegmentedControl | `ui/SegmentedControl.tsx` | 2–5 variant |
| EmptyState | `ui/EmptyState.tsx` | ikonka, matn, amal tugmasi |
| Skeleton | `ui/Skeleton.tsx` | yuklanish joy egasi |
| ErrorScreen | `components/ErrorScreen.tsx` | xato va «Qayta urinish» |
| Markdown | `components/Markdown.tsx` | AI javoblari, formulalar, jadvallar |
| AiAvatar | `components/AiAvatar.tsx` | robot avatari |
| Charts (Bar, Donut) | `features/finance/components/Charts.tsx` | interaktiv |

**3.0 da qo‘shiladigan komponentlar:**
- `BentoGrid`: 2 ustunli, kartochka o‘lchami 1×1 yoki 2×1, tartiblanadi.
- `PermissionSheet`: AI ruxsati uchun yagona oyna. Unda nima yuborilishi, hajmi va kimga yuborilishi ko‘rsatiladi.
- `Recorder`: yozish tugmasi, vaqt va to‘lqin chizig‘i.
- `Tag`, `TagInput`.
- `Graph`: bilimlar xaritasi.
- `Timeline`: ertalabki va kechki hisobot.
- `HabitRing`: odat progressi.

## 6. Holatlar (har ekranda majburiy)

| Holat | Qoida |
|---|---|
| Yuklanmoqda | 300 ms dan uzoq bo‘lsa, `Skeleton`. AI javobi uchun streaming yoki «o‘ylayapti» ko‘rsatiladi |
| Bo‘sh | `EmptyState`: nima uchun bo‘sh ekani va birinchi amal tugmasi |
| Xato | Tushunarli o‘zbekcha matn va «Qayta urinish». Texnik kod faqat ichki logda |
| Internetsiz | Mahalliy funksiyalar ishlaydi. AI tugmasi «Internet kerak» yozuvini ko‘rsatadi |
| Ruxsat yo‘q | Ruxsat oynasi, rad etilsa ham ilova ishlashda davom etadi |

## 7. Navigatsiya va modullarni guruhlash

Pastki menyuda 5 ta tab bo‘ladi. **Markazda AI** turadi (o‘zgarmaydi):

| Tab | Ichidagi modullar (3.0) |
|---|---|
| **Bosh sahifa** | Daily Briefing, BentoGrid: foydalanuvchi tanlagan kartochkalar |
| **Reja** | Kalendar, vazifalar, Productivity (Pomodoro, odatlar, Eisenhower), Learning Path |
| **AI** | Chat va agent, Scanner va Recorder tezkor tugmalari |
| **Moliya** | Smart Finance Pro |
| **Profil** | O‘qish: O‘quv markazi, University Hub, Second Brain. Shuningdek Life OS, Sozlamalar va Maxfiylik markazi |

Yangi tab qo‘shilmaydi. Kam ishlatiladigan modullar Profil ichida guruhlarga ajratiladi. Life OS standart holatda o‘chiq.

## 8. Harakat va sezgi

- **Animatsiya:** 150–250 ms, `ease-out`. Tizimda «Harakatni kamaytirish» yoqilgan bo‘lsa, animatsiya o‘chiriladi.
- **Haptic** (`expo-haptics`):
  - `selection`: tanlov;
  - `success`: saqlandi yoki bajarildi;
  - `warning`: limit yoki xato;
  - `impact light`: Pomodoro boshlanishi.

  Sozlamada o‘chirish mumkin bo‘ladi. Hozir faqat 1 ta joyda ishlatiladi, 3.0 da hamma joyga yoyiladi.

## 9. Matn uslubi (o‘zbekcha)

- Lotin yozuvi, `o‘` va `g‘` uchun `‘` (U+2018), tutuq belgisi uchun `’` (U+2019).
- Murojaat «siz» shaklida. Tugmalar fe’l bilan yoziladi: «Saqlash», «Yuborish», «Bekor qilish».
- AI natijasi kafolat emas: «AI taxmini», «tekshirib ko‘ring».
