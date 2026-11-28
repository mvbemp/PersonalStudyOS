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
import { darkColors, lightColors, type Colors } from './palette';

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

export function useColors(): Colors {
  return PALETTES[useScheme()];
}

// StyleSheet.create qabul qiladigan uslublar turi (React Native'ning o'z turi)
type StyleDefinitions = Parameters<typeof StyleSheet.create>[0];

// Uslublar fabrikasi: har bir rejim uchun bir marta yaratiladi va keshlanadi
export function makeStyles<S extends StyleDefinitions>(factory: (colors: Colors) => S & StyleDefinitions) {
  const cache: Partial<Record<Scheme, Readonly<S>>> = {};
  return function useStyles(): Readonly<S> {
    const scheme = useScheme();
    if (!cache[scheme]) cache[scheme] = StyleSheet.create(factory(PALETTES[scheme]));
    return cache[scheme]!;
  };
}
