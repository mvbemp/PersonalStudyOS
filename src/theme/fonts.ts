// SHRIFT — ilova bo'ylab Inter.
//
// Expo'da har bir qalinlik alohida shrift nomi bilan yuklanadi (Inter_700Bold va h.k.).
// Shuning uchun `fontWeight` o'rniga mos `fontFamily` qo'yiladi — buni `fontStyleFor()` qiladi,
// uni esa `@/components/ui/Text` dagi Text/TextInput avtomatik chaqiradi.
// Komponentlarda odatdagidek `fontWeight: '700'` yozaverasiz.

import { Inter_300Light } from '@expo-google-fonts/inter/300Light';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';

// useFonts() ga beriladigan xarita: kalit — shrift nomi
export const FONT_ASSETS = {
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
};

export type FontFamily = keyof typeof FONT_ASSETS;

const BY_WEIGHT: Record<string, FontFamily> = {
  '100': 'Inter_300Light',
  '200': 'Inter_300Light',
  '300': 'Inter_300Light',
  '400': 'Inter_400Regular',
  normal: 'Inter_400Regular',
  '500': 'Inter_500Medium',
  '600': 'Inter_600SemiBold',
  '700': 'Inter_700Bold',
  bold: 'Inter_700Bold',
  '800': 'Inter_800ExtraBold',
  '900': 'Inter_800ExtraBold',
};

export function fontFamilyFor(weight: string | number | undefined): FontFamily {
  return BY_WEIGHT[String(weight ?? '400')] ?? 'Inter_400Regular';
}

// Ilova shrifti ishlatilmaydigan oilalar (masalan, kod uchun monospace) — tegilmaydi
const INTER = new Set<string>(Object.keys(FONT_ASSETS));
export function isAppFont(family: unknown): boolean {
  return family === undefined || (typeof family === 'string' && INTER.has(family));
}

// Navigatsiya sarlavhasi, pastki panel va SVG matni kabi Text komponenti bo'lmagan joylar uchun
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heavy: 'Inter_800ExtraBold',
} as const;
