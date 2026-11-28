// BOSH SAHIFA — ilova ochilganda birinchi ko'rinadigan ekran.

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ModuleCard } from '@/components/ModuleCard';
import { TodaySchedule } from '@/features/schedule/components/TodaySchedule';
import { useSettingsStore } from '@/features/settings/store';
import { TodayTasks } from '@/features/study/components/TodayTasks';
import { formatUzbekDate, getGreeting } from '@/lib/dates';
import { modules } from '@/constants/modules';
import { makeStyles, radius, spacing, useColors } from '@/theme';
import { useNow } from '@/hooks/useNow';

export default function HomeScreen() {
  const styles = useStyles();
  const colors = useColors();
  const now = useNow(); // vaqt o'z-o'zidan yangilanib turadi
  const router = useRouter(); // ekranlar orasida o'tish uchun
  const name = useSettingsStore((s) => s.name.trim());

  // Bo'limlarni 3 tadan qatorlarga ajratamiz: 6 ta bo'lim = 2 qator
  const PER_ROW = 3;
  const rows = [];
  for (let i = 0; i < modules.length; i += PER_ROW) {
    rows.push(modules.slice(i, i + PER_ROW));
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* 1. Yuqori qism: salomlashish va sana */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.date}>{formatUzbekDate(now)}</Text>
            <Text style={styles.greeting} numberOfLines={2}>
              {getGreeting(now)}
              {name ? `, ${name}` : ''} 👋
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/sozlamalar')}
            style={({ pressed }) => [styles.avatar, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
            accessibilityLabel="Sozlamalar"
          >
            <Ionicons name="person" size={22} color={colors.text} />
          </Pressable>
        </View>

        {/* 2. Bugungi dars jadvali va vazifalar */}
        <TodaySchedule now={now} />
        <TodayTasks />

        {/* 3. Asosiy kartochka: ko'k-binafsha gradient */}
        <LinearGradient
          colors={[colors.blue, colors.violet]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <Text style={styles.heroLabel}>Personal Study OS</Text>
          <Text style={styles.heroTitle}>Bugun nimani o‘rganamiz?</Text>
          <Text style={styles.heroText}>
            AI yordamchidan savol so‘rang yoki o‘qish rejangizni ko‘rib chiqing.
          </Text>
          <Pressable
            onPress={() => router.push('/ai-yordamchi')}
            style={({ pressed }) => [styles.heroButton, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="sparkles" size={16} color={colors.violet} />
            <Text style={styles.heroButtonText}>AI bilan suhbat</Text>
          </Pressable>
        </LinearGradient>

        {/* 4. Bo'limlar to'ri */}
        <Text style={styles.sectionTitle}>Bo‘limlar</Text>
        {rows.map((row, index) => (
          <View key={index} style={styles.row}>
            {row.map((item) => (
              <ModuleCard key={item.key} item={item} />
            ))}
            {/* Agar qator to'lmasa, kartochkalar eni bir xil qolishi uchun bo'sh joy */}
            {Array.from({ length: PER_ROW - row.length }).map((_, i) => (
              <View key={`empty-${i}`} style={{ flex: 1 }} />
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  date: {
    color: colors.textMuted,
    fontSize: 14,
    marginBottom: 2,
  },
  greeting: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  heroLabel: {
    color: colors.onAccentMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  heroTitle: {
    color: colors.onAccent,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: spacing.sm,
  },
  heroText: {
    color: colors.onAccentMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: colors.onAccent,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  heroButtonText: {
    color: colors.background,
    fontSize: 14,
    fontWeight: '700',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
}));
