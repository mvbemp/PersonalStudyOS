// BOSH SAHIFA — kunning qisqa ko'rinishi.
// Salomlashish → kunlik progress → eng yaqin imtihon → bugungi darslar → bugungi vazifalar → AI.
// Pastki o'ng burchakda "+" — tezkor qo'shish.

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AiAvatar } from '@/components/AiAvatar';
import { QuickAddSheet } from '@/components/QuickAddSheet';
import { TodaySchedule } from '@/features/schedule/components/TodaySchedule';
import { useScheduleStore } from '@/features/schedule/store';
import { BriefingCard, HabitsCard } from '@/features/productivity/components/HomeCards';
import { visibleHomeCards, type HomeCardId } from '@/features/settings/personalization';
import { useSettingsStore } from '@/features/settings/store';
import { DailyProgress, NextExam } from '@/features/study/components/HomeInsights';
import { TodayTasks } from '@/features/study/components/TodayTasks';
import { StudyCenterCard } from '@/features/studyCenter/components/StudyCenterCard';
import { useNow } from '@/hooks/useNow';
import { formatUzbekDate, getGreeting, toISODate } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { makeStyles, MIN_TOUCH, radius, readableWidth, spacing, typography, useColors } from '@/theme';

export default function HomeScreen() {
  const styles = useStyles();
  const colors = useColors();
  const now = useNow(); // vaqt o'z-o'zidan yangilanib turadi
  const router = useRouter();
  const name = useSettingsStore((s) => s.name.trim());
  const [quickAdd, setQuickAdd] = useState(false);
  const home = useSettingsStore((s) => s.home);
  const aiName = useSettingsStore((s) => s.aiName.trim() || 'AI yordamchi');
  const cards = useMemo(() => visibleHomeCards(home), [home]);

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
          <Pressable onPress={() => router.push('/qidiruv')} style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.7 }]} accessibilityRole="button" accessibilityLabel="Umumiy qidiruv">
            <Ionicons name="search" size={21} color={colors.text} />
          </Pressable>
        </View>

        <SundayScheduleBanner now={now} />

        {cards.map((id) => (
          <HomeCard key={id} id={id} now={now} aiName={aiName} />
        ))}
        {cards.length === 0 ? <Text style={styles.empty}>Bosh sahifa kartochkalari yashirilgan. Profil → Ko‘rinish bo‘limida yoqing.</Text> : null}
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

// YAKSHANBA: "kelasi hafta jadvali rasmini yuboring" — bugun allaqachon yangilangan bo'lsa ko'rinmaydi
function SundayScheduleBanner({ now }: { now: Date }) {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const photo = useScheduleStore((s) => s.photo);
  if (now.getDay() !== 0 || !photo.sundayReminder) return null;
  if (photo.lastImportAt && toISODate(new Date(photo.lastImportAt)) === toISODate(now)) return null;
  return (
    <Pressable
      onPress={() => router.push('/dars-jadvali/rasmdan')}
      style={({ pressed }) => [styles.sunday, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      accessibilityLabel="Kelasi hafta jadvali rasmini yuborish"
    >
      <View style={styles.sundayIcon}>
        <Ionicons name="camera" size={22} color={colors.onAccent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.sundayTitle}>Yangi hafta jadvali</Text>
        <Text style={styles.sundayText}>Bugun yakshanba — jadval rasmini yuboring, darslaringiz o‘zi yangilanadi</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.blue} />
    </Pressable>
  );
}

// Bosh sahifa kartochkalari — tartibi va ko'rinishi Profil → Ko'rinish da sozlanadi
function HomeCard({ id, now, aiName }: { id: HomeCardId; now: Date; aiName: string }): ReactNode {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  switch (id) {
    case 'briefing':
      return <BriefingCard now={now} />;
    case 'habits':
      return <HabitsCard now={now} />;
    case 'progress':
      return <DailyProgress now={now} />;
    case 'exam':
      return <NextExam />;
    case 'schedule':
      return <TodaySchedule now={now} />;
    case 'tasks':
      return <TodayTasks />;
    case 'studyCenter':
      return <StudyCenterCard />;
    case 'ai':
      return (
        <Pressable onPress={() => router.push('/ai')} accessibilityRole="button" accessibilityLabel={`${aiName}. Savol bering yoki masala rasmini yuboring`}>
          {({ pressed }) => (
            <LinearGradient colors={[colors.blue, colors.violet]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.aiCard, pressed && { opacity: 0.9 }]}>
              <View style={styles.aiAvatar}>
                <AiAvatar size={56} rounded={16} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.aiTitle}>{aiName}</Text>
                <Text style={styles.aiText}>Savol bering, masala rasmini yuboring yoki “ertaga referat bor” deb yozing</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.onAccent} />
            </LinearGradient>
          )}
        </Pressable>
      );
  }
}

const useStyles = makeStyles((colors) => ({
  empty: { ...typography.subhead, color: colors.textMuted, textAlign: 'center', marginVertical: spacing.lg },
  sunday: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.blue + '55',
    backgroundColor: colors.blue + '14',
  },
  sundayIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  sundayTitle: { ...typography.headline, color: colors.text },
  sundayText: { ...typography.footnote, color: colors.textMuted, marginTop: 2, lineHeight: 18 },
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
  aiAvatar: { borderRadius: radius.lg, backgroundColor: colors.surface, padding: 2 },
  aiTitle: { ...typography.headline, color: colors.onAccent },
  aiText: { ...typography.footnote, color: colors.onAccentMuted, marginTop: 2, lineHeight: 18 },
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    width: 58,
    height: 58,
    borderRadius: radius.full,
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
