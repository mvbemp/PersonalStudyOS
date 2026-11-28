// Ilovaning asosiy "qolipi" (layout).
// Bu yerda barcha ekranlar uchun umumiy sozlamalar: qorong'i fon, sarlavha uslubi.
// AppLock — biometrik qulf yoqilgan bo'lsa, ilova mazmunini Face ID ortiga yashiradi.

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppLock } from '@/components/AppLock';
import { useColors, useScheme } from '@/theme';

export default function RootLayout() {
  const colors = useColors();
  const scheme = useScheme();

  // Navigatsiya (sarlavha, orqa fon) ham tanlangan rejim ranglarida bo'lsin
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: colors.background, card: colors.background, text: colors.text, border: colors.border, primary: colors.blue },
  };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <AppLock>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.text,
            headerTitleStyle: { fontWeight: '700' },
            headerShadowVisible: false,
            headerBackTitle: 'Orqaga',
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Bosh sahifa' }} />
          <Stack.Screen name="ai-yordamchi" options={{ title: 'AI yordamchi' }} />
          <Stack.Screen name="ai-tarix" options={{ title: 'AI amallari tarixi' }} />

          <Stack.Screen name="mening-oqishim/index" options={{ title: 'Mening o‘qishim' }} />
          <Stack.Screen name="mening-oqishim/vazifa" options={{ title: 'Vazifa', presentation: 'modal' }} />

          <Stack.Screen name="dars-jadvali/index" options={{ title: 'Dars jadvali' }} />
          <Stack.Screen name="dars-jadvali/dars" options={{ title: 'Dars', presentation: 'modal' }} />

          <Stack.Screen name="hujjatlar/index" options={{ title: 'Hujjatlar' }} />
          <Stack.Screen name="hujjatlar/konspekt" options={{ title: 'Konspekt' }} />

          <Stack.Screen name="moliya/index" options={{ title: 'Mening moliyam' }} />
          <Stack.Screen name="moliya/amal" options={{ title: 'Yozuv', presentation: 'modal' }} />

          <Stack.Screen name="sozlamalar" options={{ title: 'Sozlamalar' }} />
        </Stack>
      </AppLock>
    </ThemeProvider>
  );
}
