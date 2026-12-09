// BOSH SAHIFA BLOKLARI: kunlik progress va eng yaqin imtihon.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedFill } from '@/components/ui/Blocks';
import { Text } from '@/components/ui/Text';
import { useScheduleStore } from '@/features/schedule/store';
import { getLessonStatus, getLessonsForDay } from '@/features/schedule/utils';
import { daysBetween, formatShortDate, todayISO } from '@/lib/dates';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors } from '@/theme';
import { useStudyStore } from '../store';
import { getDailyTaskProgress, getNextExam } from '../utils';

// ---------- Kunlik progress ----------

export function DailyProgress({ now }: { now: Date }) {
  const styles = useStyles();
  const lessons = useScheduleStore((s) => s.lessons);
  const tasks = useStudyStore((s) => s.tasks);

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const today = useMemo(() => getLessonsForDay(lessons, now.getDay()), [lessons, now]);
  const lessonsDone = today.filter((l) => getLessonStatus(l, nowMin) === 'tugadi').length;
  const t = useMemo(() => getDailyTaskProgress(tasks, now), [tasks, now]);

  const total = today.length + t.total;
  const done = lessonsDone + t.done;
  const percent = total ? Math.round((done / total) * 100) : 0;
  // Bosh sahifaning yagona "kirish" harakati: kun natijasi noldan to'ladi
  const fill = useAnimatedFill(percent, true);

  const label =
    total === 0
      ? 'Bugun reja bo‘sh — dam olish yoki mustaqil o‘qish kuni'
      : percent === 100
        ? 'Bugungi reja to‘liq bajarildi. Barakalla! 🎉'
        : `${total - done} ta ish qoldi`;

  return (
    <View
      style={styles.card}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Kunlik progress: ${percent} foiz. Darslar ${lessonsDone} dan ${today.length}, vazifalar ${t.done} dan ${t.total}`}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
    >
      <View style={styles.progressTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>Kunlik progress</Text>
          <Text style={styles.muted}>{label}</Text>
        </View>
        <Text style={styles.percent}>{percent}%</Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, fill]} />
      </View>
      <View style={styles.metrics}>
        <Text style={styles.metric}>
          📚 Darslar <Text style={styles.metricValue}>{lessonsDone}/{today.length}</Text>
        </Text>
        <Text style={styles.metric}>
          ✅ Vazifalar <Text style={styles.metricValue}>{t.done}/{t.total}</Text>
        </Text>
      </View>
    </View>
  );
}

// ---------- Eng yaqin imtihon ----------

export function NextExam() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const tasks = useStudyStore((s) => s.tasks);
  const exam = useMemo(() => getNextExam(tasks), [tasks]);

  if (!exam) {
    return (
      <Pressable
        onPress={() => router.push({ pathname: '/mening-oqishim/vazifa', params: { kind: 'imtihon' } })}
        style={({ pressed }) => [styles.card, styles.examEmpty, pressed && { opacity: 0.8 }]}
        accessibilityRole="button"
        accessibilityLabel="Imtihon qo‘shish"
      >
        <Ionicons name="school-outline" size={22} color={colors.violet} />
        <Text style={[styles.muted, { flex: 1 }]}>Yaqin imtihon yo‘q</Text>
        <Text style={styles.link}>+ Imtihon</Text>
      </Pressable>
    );
  }

  const days = daysBetween(todayISO(), exam.dueDate!);
  const countdown = days === 0 ? 'Bugun!' : days === 1 ? 'Ertaga' : `${days} kun qoldi`;
  const urgent = days <= 2;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/mening-oqishim/vazifa', params: { id: exam.id } })}
      style={({ pressed }) => [styles.card, styles.examCard, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      accessibilityLabel={`Eng yaqin imtihon: ${exam.title}${exam.subject ? `, ${exam.subject}` : ''}. ${formatShortDate(exam.dueDate!)}, ${countdown}`}
    >
      <View style={[styles.examIcon, { backgroundColor: colors.violet + '1F' }]}>
        <Ionicons name="school" size={22} color={colors.violet} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.caption}>Eng yaqin imtihon</Text>
        <Text style={styles.examTitle} numberOfLines={2}>
          {exam.title}
        </Text>
        <View style={styles.examMeta}>
          <View style={[styles.badge, { backgroundColor: (urgent ? colors.red : colors.violet) + '1F' }]}>
            <Text style={[styles.badgeText, { color: urgent ? colors.red : colors.violet }]}>{countdown}</Text>
          </View>
          <Text style={[styles.muted, { flex: 1, marginTop: 0 }]} numberOfLines={1}>
            {[formatShortDate(exam.dueDate!), exam.subject].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  progressTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardTitle: { ...typography.headline, color: colors.text },
  muted: { ...typography.footnote, color: colors.textMuted, marginTop: 2 },
  percent: { ...typography.title1, color: colors.blue },
  track: { height: 8, borderRadius: radius.full, backgroundColor: colors.surfaceLight, overflow: 'hidden', marginTop: spacing.md },
  fill: { height: '100%', borderRadius: radius.full, backgroundColor: colors.blue },
  metrics: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.sm },
  metric: { ...typography.footnote, color: colors.textMuted },
  metricValue: { color: colors.text, fontWeight: '700' },
  examCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  examMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 6 },
  examEmpty: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: MIN_TOUCH + 12 },
  examIcon: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  caption: { ...typography.caption, color: colors.textMuted, fontWeight: '600' },
  examTitle: { ...typography.headline, color: colors.text, marginTop: 2 },
  badge: { borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { ...typography.caption, fontWeight: '700' },
  link: { ...typography.subhead, fontWeight: '700', color: colors.blue },
}));
