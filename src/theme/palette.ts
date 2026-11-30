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

export const radius = { sm: 10, md: 14, lg: 20, xl: 28 } as const;

// Apple HIG matn o'lchamlari (pt)
export const typography = {
  largeTitle: { fontSize: 32, fontWeight: '800' as const, letterSpacing: 0.2 },
  title1: { fontSize: 26, fontWeight: '800' as const },
  title2: { fontSize: 21, fontWeight: '700' as const },
  title3: { fontSize: 19, fontWeight: '700' as const },
  headline: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  callout: { fontSize: 15, fontWeight: '400' as const },
  subhead: { fontSize: 14, fontWeight: '400' as const },
  footnote: { fontSize: 13, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '500' as const },
};

// Apple tavsiyasi: bosiladigan element kamida 44×44 pt
export const MIN_TOUCH = 44;

// Katta ekranlarda (iPad) matn juda cho'zilib ketmasligi uchun kontent kengligi chegarasi
export const CONTENT_MAX_WIDTH = 680;
export const readableWidth = { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' } as const;
