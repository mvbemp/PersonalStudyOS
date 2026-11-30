// THEME TIZIMI — yorug' / qorong'i / avtomatik rejim.
//
// Komponentda ishlatish:
//   const useStyles = makeStyles((colors) => ({
//     card: { backgroundColor: colors.surface },
//   }));
//
//   function MyCard() {
//     const styles = useStyles();      // rejimga mos uslublar
//     const colors = useColors();      // ikonka va boshqa joylar uchun ranglar
//     ...
//   }
//
// Rejim Sozlamalar → Ko'rinish bo'limida tanlanadi (standart — "Tizim bo'yicha").

import { StyleSheet, useColorScheme } from 'react-native';
import { useSettingsStore } from '@/features/settings/store';
import { darkColors, lightColors, withAccent, type Colors } from './palette';

export * from './palette';

export type Scheme = 'light' | 'dark';

const PALETTES: Record<Scheme, Colors> = { light: lightColors, dark: darkColors };

// Hozir qaysi rejim ishlayapti
export function useScheme(): Scheme {
  const mode = useSettingsStore((s) => s.themeMode);
  const system = useColorScheme();
  if (mode === 'light' || mode === 'dark') return mode;
  return system === 'light' ? 'light' : 'dark'; // noma'lum bo'lsa — brend rangi: qorong'i
}

// Aksent rang va shrift o'lchami bilan birga — "ko'rinish kaliti"
function useLook(): { scheme: Scheme; key: string; colors: Colors; fontScale: number } {
  const scheme = useScheme();
  const accent = useSettingsStore((s) => s.accent);
  const fontScale = useSettingsStore((s) => s.fontScale);
  const key = `${scheme}|${accent}|${fontScale}`;
  let colors = colorCache.get(`${scheme}|${accent}`);
  if (!colors) {
    colors = withAccent(PALETTES[scheme], scheme, accent);
    colorCache.set(`${scheme}|${accent}`, colors);
  }
  return { scheme, key, colors, fontScale };
}
const colorCache = new Map<string, Colors>();

export function useColors(): Colors {
  return useLook().colors;
}

// Ilova ichidagi shrift o'lchami (90–130%). Tizim shrift o'lchami bunga qo'shimcha ko'paytiriladi.
export function useFontScale(): number {
  return useSettingsStore((s) => s.fontScale);
}

// Uslublardagi fontSize/lineHeight ni ko'paytirish (boshqa qiymatlar o'zgarmaydi)
export function scaleFonts<T extends Record<string, unknown>>(styles: T, k: number): T {
  if (k === 1) return styles;
  const out: Record<string, unknown> = {};
  for (const [name, style] of Object.entries(styles)) {
    if (style && typeof style === 'object' && !Array.isArray(style)) {
      const s = { ...(style as Record<string, unknown>) };
      if (typeof s.fontSize === 'number') s.fontSize = Math.round(s.fontSize * k * 10) / 10;
      if (typeof s.lineHeight === 'number') s.lineHeight = Math.round(s.lineHeight * k * 10) / 10;
      out[name] = s;
    } else out[name] = style;
  }
  return out as T;
}

// StyleSheet.create qabul qiladigan uslublar turi (React Native'ning o'z turi)
type StyleDefinitions = Parameters<typeof StyleSheet.create>[0];

// Uslublar fabrikasi: har bir ko'rinish (rejim + aksent + shrift) uchun bir marta yaratiladi va keshlanadi
export function makeStyles<S extends StyleDefinitions>(factory: (colors: Colors) => S & StyleDefinitions) {
  const cache = new Map<string, Readonly<S>>();
  return function useStyles(): Readonly<S> {
    const { key, colors, fontScale } = useLook();
    let styles = cache.get(key);
    if (!styles) {
      styles = StyleSheet.create(scaleFonts(factory(colors), fontScale)) as Readonly<S>;
      cache.set(key, styles);
    }
    return styles;
  };
}
