// Ilovaning asosiy "qolipi" (layout).
// (tabs) — pastki panelli asosiy ekranlar; qolganlari (formalar, hujjatlar, sozlamalar) ustidan ochiladi.
// AppLock — biometrik qulf yoqilgan bo'lsa, ilova mazmunini Face ID ortiga yashiradi.

import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppLock } from '@/components/AppLock';
import { DialogHost } from '@/components/DialogHost';
import { FinanceSync } from '@/features/finance/FinanceSync';
import { NotificationSync } from '@/features/planner/NotificationSync';
import { useFonts } from 'expo-font';
import { textSize, useColors, useScheme } from '@/theme';
import { FONT_ASSETS, fonts } from '@/theme/fonts';
import { initTelegram, isTelegram, setTelegramBack } from '@/lib/telegram';
import { syncScheduleFromBot } from '@/features/schedule/botSync';
import { autoSyncHero } from '@/features/hero/sync';
import { AppState } from 'react-native';

// Kutilmagan xato bo'lsa — tushunarli o'zbekcha ekran (Expo Router shu nomdagi eksportni ishlatadi)
export { ErrorScreen as ErrorBoundary } from '@/components/ErrorScreen';

// Telegram Mini App: ekran sozlamalari va "Orqaga" tugmasi (Android'da ilovani yopib yubormasin)
function TelegramBridge({ background }: { background: string }) {
  const pathname = usePathname();
  useEffect(() => initTelegram(background), [background]);
  // Botga yuborilgan jadval rasmlari: ochilganda va ilovaga qaytilganda tekshiriladi
  useEffect(() => {
    if (!isTelegram()) return;
    const run = () => void syncScheduleFromBot();
    const t = setTimeout(run, 1200); // ma'lumotlar xotiradan o'qilib bo'lsin
    const onVisible = () => document.visibilityState === 'visible' && run();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(t);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  useEffect(() => {
    if (!isTelegram()) return;
    const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
    return setTelegramBack(pathname !== '/', back);
  }, [pathname]);
  return null;
}

// Hero (universitet tizimi): ilova ochilganda va qaytganda — 3 soatda bir martadan ko'p emas
function HeroAutoSync() {
  useEffect(() => {
    const t = setTimeout(() => void autoSyncHero(), 2500); // ma'lumotlar xotiradan o'qilib bo'lsin
    const sub = AppState.addEventListener('change', (st) => st === 'active' && void autoSyncHero());
    return () => {
      clearTimeout(t);
      sub.remove();
    };
  }, []);
  return null;
}

export default function RootLayout() {
  const colors = useColors();
  const scheme = useScheme();
  // Inter shrifti (ilova ichida, internetsiz). Yuklanmasa ham ilova tizim shrifti bilan ochiladi.
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);

  // Navigatsiya (sarlavha, orqa fon) ham tanlangan rejim ranglarida bo'lsin
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: colors.background, card: colors.background, text: colors.text, border: colors.border, primary: colors.blue },
    fonts: {
      regular: { fontFamily: fonts.regular, fontWeight: 'normal' as const },
      medium: { fontFamily: fonts.medium, fontWeight: 'normal' as const },
      bold: { fontFamily: fonts.bold, fontWeight: 'normal' as const },
      heavy: { fontFamily: fonts.heavy, fontWeight: 'normal' as const },
    },
  };

  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <TelegramBridge background={colors.background} />
      <AppLock>
        <NotificationSync />
        <HeroAutoSync />
        <FinanceSync />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.text,
            headerTitleStyle: { fontFamily: fonts.bold, fontSize: textSize.headline },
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

          <Stack.Screen name="oquv-markazi/index" options={{ title: 'AI O‘quv markazi' }} />
          <Stack.Screen name="oquv-markazi/hujjatlar" options={{ title: 'PDF va hujjatlar' }} />
          <Stack.Screen name="oquv-markazi/hujjat" options={{ title: 'Hujjat' }} />
          <Stack.Screen name="oquv-markazi/testlar" options={{ title: 'AI Test' }} />
          <Stack.Screen name="oquv-markazi/test-yaratish" options={{ title: 'Yangi test' }} />
          <Stack.Screen name="oquv-markazi/test" options={{ title: 'Test' }} />
          <Stack.Screen name="oquv-markazi/kartochkalar" options={{ title: 'Kartochkalar' }} />
          <Stack.Screen name="oquv-markazi/toplam" options={{ title: 'To‘plam' }} />
          <Stack.Screen name="oquv-markazi/takrorlash" options={{ title: 'Takrorlash' }} />
          <Stack.Screen name="oquv-markazi/imtihon" options={{ title: 'Imtihonga tayyorgarlik' }} />
          <Stack.Screen name="oquv-markazi/tayyorgarlik" options={{ title: 'Tayyorgarlik' }} />
          <Stack.Screen name="oquv-markazi/akademik" options={{ title: 'Akademik statistika' }} />
          <Stack.Screen name="oquv-markazi/baho" options={{ title: 'Baho', presentation: 'modal' }} />
          <Stack.Screen name="oquv-markazi/baholash" options={{ title: 'Baholash tizimi' }} />

          <Stack.Screen name="mening-oqishim/vazifa" options={{ title: 'Vazifa', presentation: 'modal' }} />
          <Stack.Screen name="dars-jadvali/dars" options={{ title: 'Dars', presentation: 'modal' }} />
          <Stack.Screen name="dars-jadvali/rasmdan" options={{ title: 'Jadval rasmdan' }} />
          <Stack.Screen name="universitet/hero" options={{ title: 'Universitet tizimi (Hero)' }} />
          <Stack.Screen name="universitet/kurslar" options={{ title: 'Kurslar va materiallar' }} />
          <Stack.Screen name="universitet/kurs" options={{ title: 'Fan' }} />
          <Stack.Screen name="moliya/amal" options={{ title: 'Yozuv', presentation: 'modal' }} />
          <Stack.Screen name="moliya/byudjet" options={{ title: 'Byudjet va limitlar' }} />
          <Stack.Screen name="moliya/jamgarma" options={{ title: 'Jamg‘arma maqsadlari' }} />
          <Stack.Screen name="moliya/qarzlar" options={{ title: 'Qarzlar' }} />
          <Stack.Screen name="moliya/takroriy" options={{ title: 'Takrorlanuvchi to‘lovlar' }} />
          <Stack.Screen name="moliya/kalendar" options={{ title: 'Moliyaviy kalendar' }} />
          <Stack.Screen name="moliya/qidiruv" options={{ title: 'Qidiruv va eksport' }} />
          <Stack.Screen name="moliya/tahlil" options={{ title: 'AI moliyaviy tahlil' }} />
          <Stack.Screen name="moliya/chek" options={{ title: 'Chek rasmi' }} />
          <Stack.Screen name="moliya/hamyonlar" options={{ title: 'Hamyonlar' }} />
          <Stack.Screen name="moliya/prognoz" options={{ title: 'Prognoz va obunalar' }} />

          <Stack.Screen name="hujjatlar/index" options={{ title: 'Bilimlar bazasi' }} />
          <Stack.Screen name="hujjatlar/konspekt" options={{ title: 'Yozuv' }} />
          <Stack.Screen name="hujjatlar/graf" options={{ title: 'Bilimlar xaritasi' }} />
          <Stack.Screen name="hujjatlar/savol" options={{ title: 'Bazadan so‘rash' }} />
          <Stack.Screen name="hujjatlar/takroriy" options={{ title: 'Takroriy yozuvlar' }} />

          <Stack.Screen name="sozlamalar" options={{ title: 'Sozlamalar' }} />
          <Stack.Screen name="korinish" options={{ title: 'Ko‘rinish' }} />
          <Stack.Screen name="maxfiylik" options={{ title: 'Maxfiylik markazi' }} />
          <Stack.Screen name="kunlik-hisobot" options={{ title: 'Kunlik hisobot' }} />
          <Stack.Screen name="samaradorlik" options={{ title: 'Samaradorlik' }} />
          <Stack.Screen name="odat" options={{ title: 'Odat', presentation: 'modal' }} />
          <Stack.Screen name="hayot/index" options={{ title: 'Life OS' }} />
          <Stack.Screen name="hayot/kundalik" options={{ title: 'Kundalik' }} />
          <Stack.Screen name="hayot/xaridlar" options={{ title: 'Xaridlar ro‘yxati' }} />
          <Stack.Screen name="hayot/loyihalar" options={{ title: 'Shaxsiy loyihalar' }} />
          <Stack.Screen name="hayot/sanalar" options={{ title: 'Muhim sanalar' }} />
          <Stack.Screen name="hayot/salomatlik" options={{ title: 'Salomatlik' }} />
          <Stack.Screen name="skaner" options={{ title: 'Aqlli skaner' }} />
          <Stack.Screen name="maruza/index" options={{ title: 'Ma’ruzalar' }} />
          <Stack.Screen name="maruza/yozish" options={{ title: 'Ma’ruzani yozish' }} />
          <Stack.Screen name="maruza/yozuv" options={{ title: 'Ma’ruza' }} />
          <Stack.Screen name="universitet/index" options={{ title: 'University Hub' }} />
          <Stack.Screen name="universitet/sozlama" options={{ title: 'Baholash qoidasi' }} />
          <Stack.Screen name="yol-xaritasi/index" options={{ title: 'O‘quv yo‘l xaritasi' }} />
          <Stack.Screen name="yol-xaritasi/yangi" options={{ title: 'Yangi yo‘l xaritasi' }} />
          <Stack.Screen name="yol-xaritasi/reja" options={{ title: 'Yo‘l xaritasi' }} />
        </Stack>
      </AppLock>
      <DialogHost />
    </ThemeProvider>
  );
}
