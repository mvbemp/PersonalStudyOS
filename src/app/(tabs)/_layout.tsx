// PASTKI NAVIGATSIYA PANELI
// Bosh sahifa · Reja · [AI] · Moliya · Profil
// AI tugmasi markazda, biroz ko'tarilgan va gradient halqa bilan ajralib turadi.

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs, type BottomTabBarButtonProps } from 'expo-router/js-tabs';
import { Pressable, Text, View, type ColorValue } from 'react-native';
import { AiAvatar } from '@/components/AiAvatar';
import type { IconName } from '@/constants/modules';
import { haptics } from '@/lib/haptics';
import { makeStyles, typography, useColors } from '@/theme';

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
          <AiAvatar size={46} />
        </View>
      </LinearGradient>
      <Text style={[styles.aiLabel, { color: focused ? colors.violet : colors.textMuted }]}>AI</Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  const colors = useColors();
  return (
    <Tabs
      screenListeners={{ tabPress: () => haptics.select() }}
      screenOptions={{
        tabBarActiveTintColor: colors.blue,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: undefined },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarHideOnKeyboard: true,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Bosh sahifa', headerShown: false, tabBarIcon: ({ color, focused }) => <TabIcon name="home-outline" active="home" color={color} focused={focused} /> }}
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
    width: 58,
    height: 58,
    borderRadius: 29,
    padding: 3,
    marginTop: -18, // panel ustiga biroz chiqib turadi
    shadowColor: colors.violet,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  aiInner: {
    flex: 1,
    borderRadius: 26,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  aiLabel: { ...typography.caption, fontSize: 11, fontWeight: '700', marginTop: 2 },
}));
