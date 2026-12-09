// MATN KOMPONENTLARI — react-native'dagi Text/TextInput o'rniga shular ishlatiladi.
//
// Vazifasi: uslubdagi `fontWeight` ni Inter shriftining mos qalinligiga aylantirish
// (Expo'da har qalinlik — alohida shrift nomi). Boshqa hamma narsa asl komponentdek ishlaydi.
//
//   import { Text, TextInput } from '@/components/ui/Text';
//   <Text style={{ fontWeight: '700' }}>…</Text>   →  fontFamily: 'Inter_700Bold'
//
// Ichma-ich matn (<Text>… <Text style={{ color }}>…</Text></Text>) o'z qalinligini bermasa,
// ota-matnning shriftini meros oladi. Monospace kabi boshqa shriftlarga tegilmaydi.

import { createContext, useContext, type ComponentPropsWithRef } from 'react';
import { Text as RNText, TextInput as RNTextInput, StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import { fontFamilyFor, isAppFont } from '@/theme/fonts';

const InsideText = createContext(false);

export function resolveFont(style: StyleProp<TextStyle>, nested: boolean): StyleProp<TextStyle> {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  if (!isAppFont(flat.fontFamily)) return style;
  if (flat.fontWeight === undefined) {
    // Shrift aniq berilgan yoki ota-matndan meros olinadi
    if (flat.fontFamily !== undefined || nested) return style;
    return [style, { fontFamily: fontFamilyFor('400') }];
  }
  // Qalinlik shrift nomining o'zida — 'normal' qo'yamiz, aks holda brauzer/Android sun'iy qalinlashtiradi
  return [style, { fontFamily: fontFamilyFor(flat.fontWeight), fontWeight: 'normal' }];
}

export function Text({ style, ...rest }: ComponentPropsWithRef<typeof RNText>) {
  const nested = useContext(InsideText);
  const text = <RNText {...rest} style={resolveFont(style, nested)} />;
  return nested ? text : <InsideText.Provider value>{text}</InsideText.Provider>;
}

export function TextInput({ style, ...rest }: ComponentPropsWithRef<typeof RNTextInput>) {
  return <RNTextInput {...rest} style={resolveFont(style, false)} />;
}
