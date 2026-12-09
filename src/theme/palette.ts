// RANGLAR PALITRASI — ilovaning BARCHA ranglari faqat shu yerda.
//
// Ikki to'plam: qorong'i (dark) va yorug' (light). Ikkalasida ham kalitlar bir xil,
// shuning uchun komponentlar qaysi rejimda ekanini bilmaydi — faqat `colors.text`,
// `colors.surface` kabi nomlarni ishlatadi.
//
// Rang o'zgartirmoqchi bo'lsangiz — faqat shu faylni tahrirlang.
// Matn ranglari WCAG o'qilish me'yoriga mos (fon bilan kontrast ≥ 4.5:1) —
// src/theme/__tests__/contrast.test.ts buni avtomatik tekshiradi.

export type Colors = {
  background: string; // ekran foni
  surface: string; // kartochka foni
  surfaceLight: string; // ikkinchi darajali yuza (chip, kirish maydoni ichi)
  border: string; // nozik chegara
  text: string; // asosiy matn
  textMuted: string; // ikkinchi darajali matn
  onAccent: string; // rangli tugma ustidagi matn
  onAccentMuted: string; // gradient ustidagi ikkinchi darajali matn
  glass: string; // gradient ustidagi yarim shaffof tugma foni
  scrim: string; // rasmni to'liq ko'rish oynasi foni
  dim: string; // pastki oyna ochilganda orqa fonni xiralashtirish
  blue: string;
  violet: string;
  cyan: string;
  green: string;
  amber: string;
  pink: string;
  red: string;
  lime: string;
  shadow: string;
};

export const darkColors: Colors = {
  background: '#0A0F1E',
  surface: '#121A2F',
  surfaceLight: '#1A2440',
  border: '#232F52',
  text: '#F1F4FF',
  textMuted: '#97A2C3',
  onAccent: '#FFFFFF',
  onAccentMuted: 'rgba(255,255,255,0.85)',
  glass: 'rgba(10,15,30,0.30)',
  scrim: 'rgba(0,0,0,0.95)',
  dim: 'rgba(0,0,0,0.45)',
  blue: '#5B85FF',
  violet: '#9B6CFA',
  cyan: '#22D3EE',
  green: '#34D399',
  amber: '#FBBF24',
  pink: '#F472B6',
  red: '#F87171',
  lime: '#A3E635',
  shadow: '#000000',
};

export const lightColors: Colors = {
  background: '#F2F4F8',
  surface: '#FFFFFF',
  surfaceLight: '#E9ECF3',
  border: '#DCE1EB',
  text: '#0B1220',
  textMuted: '#525D76',
  onAccent: '#FFFFFF',
  onAccentMuted: 'rgba(255,255,255,0.85)',
  glass: 'rgba(10,15,30,0.30)',
  scrim: 'rgba(0,0,0,0.95)',
  dim: 'rgba(0,0,0,0.45)',
  blue: '#2F5BEA',
  violet: '#6D3FE0',
  cyan: '#0B7C92',
  green: '#0F7A4C',
  amber: '#9A5B00',
  pink: '#B8306F',
  red: '#C93636',
  lime: '#4D7C0F',
  shadow: '#1B2440',
};

// AKSENT RANG TO'PLAMLARI (Sozlamalar → Ko'rinish).
// `blue` — asosiy amal rangi (tugma, faol tab), `violet` — ikkinchi (AI, gradient).
// Har to'plam ikkala rejim uchun kontrast testidan o'tadi (contrast.test.ts).
export type AccentId = 'kok' | 'zumrad' | 'quyosh' | 'pushti';
type AccentPair = { blue: string; violet: string };
export const ACCENTS: { id: AccentId; label: string; dark: AccentPair; light: AccentPair }[] = [
  { id: 'kok', label: 'Ko‘k-binafsha', dark: { blue: darkColors.blue, violet: darkColors.violet }, light: { blue: lightColors.blue, violet: lightColors.violet } },
  { id: 'zumrad', label: 'Zumrad', dark: { blue: '#1E9E8A', violet: '#3E8FE0' }, light: { blue: '#0F766E', violet: '#0E7490' } },
  { id: 'quyosh', label: 'Quyosh', dark: { blue: '#D9692B', violet: '#E0558F' }, light: { blue: '#C2410C', violet: '#BE185D' } },
  { id: 'pushti', label: 'Pushti', dark: { blue: '#D84B8A', violet: '#8B6CF5' }, light: { blue: '#BE185D', violet: '#7C3AED' } },
];

export function withAccent(base: Colors, scheme: 'light' | 'dark', accent: AccentId): Colors {
  const a = ACCENTS.find((x) => x.id === accent);
  if (!a || accent === 'kok') return base;
  return { ...base, ...a[scheme] };
}

// Rangli belgilar (kategoriya, bo'lim) uchun ohanglar — qiymati rejimga qarab olinadi
export type Tone = 'blue' | 'violet' | 'cyan' | 'green' | 'amber' | 'pink' | 'red' | 'lime' | 'textMuted';

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

// Burchaklar: xs — kichik belgi/progress, sm — chip, md — tugma/maydon, lg — kartochka, xl — katta blok,
// full — doira va "pill" (kenglik/balandlikning yarmidan katta bo'lgani uchun har doim to'liq yumaloq)
export const radius = { xs: 6, sm: 10, md: 14, lg: 20, xl: 28, full: 999 } as const;

// MATN O'LCHAMLARI — ilovadagi yagona shkala (pt). Raqamni to'g'ridan-to'g'ri yozmang: `textSize.footnote`.
// display/hero — faqat katta raqamlar uchun (taymer, balans, natija).
export const textSize = {
  caption2: 11,
  caption: 12,
  footnote: 13,
  subhead: 14,
  callout: 15,
  body: 16,
  headline: 17,
  title3: 20,
  title2: 22,
  title1: 28,
  largeTitle: 34,
  display: 44,
  hero: 72,
} as const;

// Matn uslublari (Inter). Katta sarlavhalarda harflar orasi biroz qisqartiriladi —
// Inter katta o'lchamda shunday zichroq va "o'ziniki" ko'rinadi.
export const typography = {
  largeTitle: { fontSize: textSize.largeTitle, fontWeight: '800' as const, letterSpacing: -0.8 },
  title1: { fontSize: textSize.title1, fontWeight: '800' as const, letterSpacing: -0.6 },
  title2: { fontSize: textSize.title2, fontWeight: '700' as const, letterSpacing: -0.4 },
  title3: { fontSize: textSize.title3, fontWeight: '700' as const, letterSpacing: -0.3 },
  headline: { fontSize: textSize.headline, fontWeight: '600' as const, letterSpacing: -0.2 },
  body: { fontSize: textSize.body, fontWeight: '400' as const },
  callout: { fontSize: textSize.callout, fontWeight: '400' as const },
  subhead: { fontSize: textSize.subhead, fontWeight: '400' as const },
  footnote: { fontSize: textSize.footnote, fontWeight: '400' as const },
  caption: { fontSize: textSize.caption, fontWeight: '500' as const },
  // Bo'lim sarlavhasi (ro'yxat ustidagi) — oddiy yozuv, KATTA HARFSIZ
  section: { fontSize: textSize.footnote, fontWeight: '600' as const },
};

// O'zgaruvchan raqamlar (balans, GPA, taymer) — har raqam bir xil kenglikda, qiymat o'zgarganda matn "sakramaydi"
export const numeric = { fontVariant: ['tabular-nums' as const] };

// Apple tavsiyasi: bosiladigan element kamida 44×44 pt
export const MIN_TOUCH = 44;

// Katta ekranlarda (iPad) matn juda cho'zilib ketmasligi uchun kontent kengligi chegarasi
export const CONTENT_MAX_WIDTH = 680;
export const readableWidth = { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' } as const;

// Kichik ko'rinadigan tugma (chip, ikonka) uchun bosish maydonini 44 pt gacha kengaytirish.
// Ko'rinish o'zgarmaydi — faqat barmoq tegadigan hudud kattalashadi.
//   <Pressable hitSlop={touchSlop(36)} …>   — 36 pt balandlikdagi chip
export function touchSlop(height: number, width = MIN_TOUCH) {
  const v = Math.max(0, Math.ceil((MIN_TOUCH - height) / 2));
  const h = Math.max(0, Math.ceil((MIN_TOUCH - width) / 2));
  return { top: v, bottom: v, left: h, right: h };
}
