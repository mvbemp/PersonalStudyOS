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

**Shrift: Inter** (`@expo-google-fonts/inter`, ilova ichida, internetsiz). Yuklanadigan qalinliklar: 300, 400, 500, 600, 700, 800.

- Matn uchun har doim `@/components/ui/Text` dagi `Text` va `TextInput` ishlatiladi, `react-native` dagisi emas.
  Ular `fontWeight: '700'` ni `fontFamily: 'Inter_700Bold'` ga aylantiradi (Expo'da har qalinlik alohida shrift).
- Komponentlarda odatdagidek `fontWeight` yoziladi. `fontFamily` faqat Text bo‘lmagan joyda qo‘lda beriladi
  (navigatsiya sarlavhasi, pastki panel, SVG matni): `fonts.bold` va h.k. (`@/theme/fonts`).
- Ichma-ich `<Text>` o‘z qalinligini bermasa, ota-matnning shriftini meros oladi.

**O‘lchamlar shkalasi** (`textSize`, pt). Raqam to‘g‘ridan-to‘g‘ri yozilmaydi: `fontSize: textSize.footnote`.

| Kalit | pt | Uslub (`typography`) | Ishlatilishi |
|---|---|---|---|
| `caption2` | 11 | — | Eng kichik izoh, grafik o‘qi. 11 dan kichik matn yo‘q |
| `caption` | 12 | `caption` 12/500 | Kichik izoh, belgi |
| `footnote` | 13 | `footnote`, `section` 13/600 | Ikkinchi darajali matn, bo‘lim sarlavhasi |
| `subhead` / `callout` | 14 / 15 | `subhead`, `callout` | Ro‘yxat izohi |
| `body` | 16 | `body` | Asosiy matn |
| `headline` | 17 | `headline` 17/600, −0.2 | Kartochka sarlavhasi |
| `title3` / `title2` | 20 / 22 | 700, −0.3 / −0.4 | Bo‘lim sarlavhalari |
| `title1` | 28 | 800, −0.6 | Katta sarlavha |
| `largeTitle` | 34 | 800, −0.8 | Tab ekran sarlavhasi, balans |
| `display` / `hero` | 44 / 72 | — | Faqat katta raqamlar (taymer, natija) |

- Katta sarlavhalarda harflar orasi manfiy (`letterSpacing`): Inter katta o‘lchamda shunday zichroq ko‘rinadi.
- O‘zgaruvchan raqamlar (balans, statistika, taymer) — `...numeric` (tabular raqamlar, qiymat o‘zgarganda matn sakramaydi).
- **Bo‘lim sarlavhalari KATTA HARF bilan yozilmaydi** — `typography.section` (13/600, `textMuted`), oddiy yozuv.

**3.0: shrift o‘lchami.**
- Ilova ichida 90%, 100%, 115% va 130% tanlovi bo‘ladi. U tizim shrift o‘lchami bilan ko‘paytiriladi, lekin umumiy chegara 1.6.
- Pastki menyu yozuvi va raqamli ko‘rsatkichlar `maxFontSizeMultiplier` bilan cheklanadi.

## 4. Oraliq, burchak va o‘lcham

- **Oraliq** (`spacing`): `xs 4 · sm 8 · md 16 · lg 24 · xl 32`. Ekran chetidan 16 pt.
- **Burchak** (`radius`): `xs 6 · sm 10 · md 14 · lg 20 · xl 28 · full`. Raqam yozilmaydi.
  - `full` — doira, chip, "pill" tugma va progress chizig‘i (balandlikning yarmi yoki undan katta).
  - `lg` — kartochka, `md` — tugma va kirish maydoni, `sm` — kichik ikonka foni, `xs` — grafik ustuni.
  - Ichma-ich burchak: ichkisi tashqisidan kichik (masalan, SegmentedControl: `md` ichida `sm`).
- **Bosish maydoni:** kamida `MIN_TOUCH = 44`. Kichik ko‘rinadigan element (chip 36, ikonka 32) ko‘rinishini
  o‘zgartirmasdan `hitSlop={touchSlop(36)}` bilan 44 pt gacha kengaytiriladi.
- **Suzuvchi tugma** (`FloatingButton`) — o‘ng pastda ixcham "pill", kontentni to‘liq kenglikda yopmaydi.
- **iPad:** kontent kengligi `CONTENT_MAX_WIDTH = 680`, `readableWidth`.

## 5. Komponentlar

| Komponent | Fayl | Holatlari |
|---|---|---|
| Text, TextInput | `ui/Text.tsx` | Inter shrifti qalinlikka qarab; `react-native` dagisi ESLint bilan taqiqlangan |
| FormFooter | `ui/FormFooter.tsx` | formaning asosiy tugmasi («Saqlash») pastga yopishadi, klaviatura bilan ko‘tariladi; o‘chirish kabi ikkinchi darajali tugmalar varaq oxirida qoladi |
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

- **Animatsiya** — `react-native-reanimated`, hammasi `ui/motion.tsx` da (`SPRING`, `FILL_TIMING`, `PressScale`, `listExit`, `listLayout`).
  Tizimda «Harakatni kamaytirish» yoqilgan bo‘lsa, Reanimated animatsiyalarni o‘zi o‘chiradi.
- **Qoida: harakat faqat foydalanuvchi amaliga javob beradi.** Ekran ochilganda bo‘limlar «suzib» chiqmaydi.
  | Qayerda | Harakat |
  |---|---|
  | `Button`, `FloatingButton`, bosiladigan `Card` | bosilganda kichrayadi (`PressScale`, 0.94–0.98), prujina |
  | `SegmentedControl` | tanlangan fon yangi bo‘lakka sirpanadi |
  | `ProgressBar` | qiymat o‘zgarganda silliq to‘ladi (650 ms, ease-out); ochilishda joyida turadi |
  | Bosh sahifa → Kunlik progress | yagona «kirish» harakati: noldan to‘ladi (`fromZero`) |
  | `TaskItem` | belgilanganda doiracha bir «sakraydi»; ro‘yxatdan chiqqan qator yo‘qoladi, qolganlari suriladi |
- `ListRow` bosilganda kichraymaydi — guruhlangan ro‘yxatda fon rangi o‘zgaradi (iOS odati).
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
