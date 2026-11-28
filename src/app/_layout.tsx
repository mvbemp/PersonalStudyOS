// Ilovaning asosiy "qolipi" (layout).
// (tabs) — pastki panelli asosiy ekranlar; qolganlari (formalar, hujjatlar, sozlamalar) ustidan ochiladi.
// AppLock — biometrik qulf yoqilgan bo'lsa, ilova mazmunini Face ID ortiga yashiradi.

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppLock } from '@/components/AppLock';
import { NotificationSync } from '@/features/planner/NotificationSync';
import { useColors, useScheme } from '@/theme';

// Kutilmagan xato bo'lsa — tushunarli o'zbekcha ekran (Expo Router shu nomdagi eksportni ishlatadi)
export { ErrorScreen as ErrorBoundary } from '@/components/ErrorScreen';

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
        <NotificationSync />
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
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Orqaga' }} />
          <Stack.Screen name="qidiruv" options={{ title: 'Qidiruv' }} />
          <Stack.Screen name="rejalar/reja" options={{ title: 'Reja', presentation: 'modal' }} />
          <Stack.Screen name="rejalar/ai" options={{ title: 'AI kunlik reja' }} />
          <Stack.Screen name="pomodoro" options={{ title: 'Pomodoro' }} />
          <Stack.Screen name="statistika" options={{ title: 'O‘qish statistikasi' }} />
          <Stack.Screen name="bildirishnomalar" options={{ title: 'Eslatmalar' }} />
          <Stack.Screen name="ai-tarix" options={{ title: 'AI amallari tarixi' }} />
          <Stack.Screen name="ai-sozlamalar" options={{ title: 'AI sozlamalari' }} />
          <Stack.Screen name="ai-suhbatlar" options={{ title: 'Suhbatlar' }} />
          <Stack.Screen name="ai-xotira" options={{ title: 'AI xotirasi' }} />

          <Stack.Screen name="mening-oqishim/vazifa" options={{ title: 'Vazifa', presentation: 'modal' }} />
          <Stack.Screen name="dars-jadvali/dars" options={{ title: 'Dars', presentation: 'modal' }} />
          <Stack.Screen name="moliya/amal" options={{ title: 'Yozuv', presentation: 'modal' }} />

          <Stack.Screen name="hujjatlar/index" options={{ title: 'Hujjatlar' }} />
          <Stack.Screen name="hujjatlar/konspekt" options={{ title: 'Konspekt' }} />

          <Stack.Screen name="sozlamalar" options={{ title: 'Sozlamalar' }} />
        </Stack>
      </AppLock>
    </ThemeProvider>
  );
}
