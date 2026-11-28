// BOSH SAHIFA — kunning qisqa ko'rinishi.
// Salomlashish → kunlik progress → eng yaqin imtihon → bugungi darslar → bugungi vazifalar → AI.
// Pastki o'ng burchakda "+" — tezkor qo'shish.

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AiAvatar } from '@/components/AiAvatar';
import { QuickAddSheet } from '@/components/QuickAddSheet';
import { TodaySchedule } from '@/features/schedule/components/TodaySchedule';
import { useSettingsStore } from '@/features/settings/store';
import { DailyProgress, NextExam } from '@/features/study/components/HomeInsights';
import { TodayTasks } from '@/features/study/components/TodayTasks';
import { StudyCenterCard } from '@/features/studyCenter/components/StudyCenterCard';
import { useNow } from '@/hooks/useNow';
import { formatUzbekDate, getGreeting } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { makeStyles, MIN_TOUCH, radius, readableWidth, spacing, typography, useColors } from '@/theme';

export default function HomeScreen() {
  const styles = useStyles();
  const colors = useColors();
  const now = useNow(); // vaqt o'z-o'zidan yangilanib turadi
  const router = useRouter();
  const name = useSettingsStore((s) => s.name.trim());
  const [quickAdd, setQuickAdd] = useState(false);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Salomlashish */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.date}>{formatUzbekDate(now)}</Text>
            <Text style={styles.greeting} accessibilityRole="header" numberOfLines={2}>
              {getGreeting(now)}
              {name ? `, ${name}` : ''} 👋
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/qidiruv')}
            style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
            accessibilityLabel="Umumiy qidiruv"
          >
            <Ionicons name="search" size={21} color={colors.text} />
          </Pressable>
        </View>

        <DailyProgress now={now} />
        <NextExam />
        <TodaySchedule now={now} />
        <TodayTasks />
        <StudyCenterCard />

        {/* AI yordamchi kartochkasi */}
        <Pressable
          onPress={() => router.push('/ai')}
          accessibilityRole="button"
          accessibilityLabel="AI yordamchi. Savol bering yoki masala rasmini yuboring"
        >
          {({ pressed }) => (
            <LinearGradient
              colors={[colors.blue, colors.violet]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.aiCard, pressed && { opacity: 0.9 }]}
            >
              <View style={styles.aiAvatar}>
                <AiAvatar size={56} rounded={16} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.aiTitle}>AI yordamchi</Text>
                <Text style={styles.aiText}>Savol bering, masala rasmini yuboring yoki “ertaga referat bor” deb yozing</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.onAccent} />
            </LinearGradient>
          )}
        </Pressable>
      </ScrollView>

      {/* Tezkor qo'shish */}
      <Pressable
        onPress={() => {
          haptics.tap();
          setQuickAdd(true);
        }}
        style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.95 }] }]}
        accessibilityRole="button"
        accessibilityLabel="Tezkor qo‘shish"
        accessibilityHint="Dars, vazifa, imtihon, xarajat yoki konspekt qo‘shish"
      >
        <Ionicons name="add" size={30} color={colors.onAccent} />
      </Pressable>
      <QuickAddSheet visible={quickAdd} onClose={() => setQuickAdd(false)} />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { ...readableWidth, padding: spacing.md, paddingBottom: 96 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm, marginBottom: spacing.lg },
  date: { ...typography.subhead, color: colors.textMuted, marginBottom: 2 },
  greeting: { ...typography.largeTitle, color: colors.text },
  iconButton: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    borderRadius: MIN_TOUCH / 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  aiAvatar: { borderRadius: 18, backgroundColor: colors.surface, padding: 2 },
  aiTitle: { ...typography.headline, color: colors.onAccent },
  aiText: { ...typography.footnote, color: colors.onAccentMuted, marginTop: 2, lineHeight: 18 },
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.blue,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
}));
