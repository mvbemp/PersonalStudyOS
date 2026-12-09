// PASTKI NAVIGATSIYA PANELI
// Bosh sahifa · Reja · [AI] · Moliya · Profil
// AI tugmasi markazda, biroz ko'tarilgan va gradient halqa bilan ajralib turadi.

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs, type BottomTabBarButtonProps } from 'expo-router/js-tabs';
import { Pressable, useWindowDimensions, View, type ColorValue } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AiAvatar } from '@/components/AiAvatar';
import type { IconName } from '@/constants/modules';
import { haptics } from '@/lib/haptics';
import { makeStyles, radius, textSize, typography, useColors } from '@/theme';
import { fonts } from '@/theme/fonts';

function TabIcon({ name, active, color, focused }: { name: IconName; active: IconName; color: ColorValue; focused: boolean }) {
  return <Ionicons name={focused ? active : name} size={24} color={color as string} />;
}

// Markazdagi AI tugmasi
function AiTabButton({ onPress, accessibilityState }: BottomTabBarButtonProps) {
  const styles = useStyles();
  const colors = useColors();
  const focused = accessibilityState?.selected;
  return (
    <Pressable
      onPress={(e) => {
        haptics.tap();
        onPress?.(e);
      }}
      style={styles.aiWrap}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel="AI yordamchi"
      accessibilityHint="AI yordamchi bilan suhbatni ochadi"
    >
      <LinearGradient colors={[colors.blue, colors.violet]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.aiRing}>
        <View style={styles.aiInner}>
          <AiAvatar size={42} />
        </View>
      </LinearGradient>
      <Text style={[styles.aiLabel, { color: focused ? colors.violet : colors.textMuted }]}>AI</Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // Pastki xavfsiz hudud yo'q qurilmalarda ham yozuvlar kesilmasligi uchun kichik bo'shliq
  const bottomPad = insets.bottom > 0 ? insets.bottom : 8;
  return (
    <Tabs
      screenListeners={{ tabPress: () => haptics.select() }}
      screenOptions={{
        tabBarActiveTintColor: colors.blue,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 60 + bottomPad,
          paddingTop: 6,
          paddingBottom: bottomPad,
        },
        // Tor ekranlarda (iPhone SE) "Bosh sahifa" to'liq sig'ishi uchun shrift biroz kichikroq
        // lineHeight — 'j', 'g', 'y' kabi harflarning pastki qismi kesilmasin ("Reja")
        tabBarLabelStyle: { fontSize: width < 360 ? 10 : 11, lineHeight: 15, fontFamily: fonts.semibold },
        tabBarHideOnKeyboard: true,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.bold, fontSize: textSize.headline },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Bosh sahifa',
          // Juda tor ekranlarda qisqa yozuv; VoiceOver uchun to'liq nom saqlanadi
          tabBarLabel: width < 360 ? 'Bosh' : 'Bosh sahifa',
          tabBarAccessibilityLabel: 'Bosh sahifa',
          headerShown: false,
          tabBarIcon: ({ color, focused }) => <TabIcon name="home-outline" active="home" color={color} focused={focused} /> }}
      />
      <Tabs.Screen name="reja" options={{ title: 'Reja', tabBarIcon: ({ color, focused }) => <TabIcon name="calendar-outline" active="calendar" color={color} focused={focused} /> }} />
      <Tabs.Screen
        name="ai"
        options={{ title: 'AI yordamchi', tabBarLabel: 'AI', tabBarButton: (props) => <AiTabButton {...props} /> }}
      />
      <Tabs.Screen name="moliya" options={{ title: 'Moliya', tabBarIcon: ({ color, focused }) => <TabIcon name="wallet-outline" active="wallet" color={color} focused={focused} /> }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: ({ color, focused }) => <TabIcon name="person-circle-outline" active="person-circle" color={color} focused={focused} /> }} />
    </Tabs>
  );
}

const useStyles = makeStyles((colors) => ({
  aiWrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-start' },
  aiRing: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    padding: 3,
    marginTop: -20, // panel ustiga biroz chiqib turadi (yozuv panel ichida qoladi)
    shadowColor: colors.violet,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  aiInner: {
    flex: 1,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  aiLabel: { ...typography.caption, fontSize: textSize.caption2, fontWeight: '700', marginTop: 1 },
}));
