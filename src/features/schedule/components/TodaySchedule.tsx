// BUGUNGI DARSLAR — Bosh sahifadagi dars jadvali bloki.
// Har bir dars uchun holat ko'rsatiladi: tugadi / hozir / keyingi.
// Ma'lumotlar store'dan olinadi — Dars jadvalida nimani o'zgartirsangiz,
// bu yerda darhol yangilanadi.

import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';
import { useScheduleStore } from '../store';
import type { Lesson } from '../types';
import { formatDuration, getLessonStatus, getLessonsForDay, toMinutes } from '../utils';

type Props = {
  now: Date;
};

export function TodaySchedule({ now }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const lessons = useScheduleStore((s) => s.lessons);
  const hasHydrated = useScheduleStore((s) => s.hasHydrated);
  const today = now.getDay();

  // useMemo — ro'yxatni faqat darslar yoki kun o'zgarganda qayta hisoblaydi
  const todayLessons = useMemo(() => getLessonsForDay(lessons, today), [lessons, today]);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  // Xotiradan hali o'qilmagan bo'lsa (bir lahza), hech narsa ko'rsatmaymiz
  if (!hasHydrated) return <View style={styles.section} />;

  // Hali boshlanmagan birinchi dars — "Keyingi" deb belgilanadi
  const nextLesson = todayLessons.find((l) => getLessonStatus(l, nowMinutes) === 'kutilmoqda');
  const allFinished =
    todayLessons.length > 0 &&
    todayLessons.every((l) => getLessonStatus(l, nowMinutes) === 'tugadi');

  return (
    <View style={styles.section}>
      {/* Sarlavha qatori */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.sectionTitle}>Bugungi darslar</Text>
          {todayLessons.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{todayLessons.length} ta</Text>
            </View>
          )}
        </View>
        <Link href={{ pathname: '/reja', params: { view: 'jadval' } }} asChild>
          <Pressable hitSlop={10} style={styles.seeAll}>
            <Text style={styles.seeAllText}>Hammasi</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.blue} />
          </Pressable>
        </Link>
      </View>

      <View style={styles.card}>
        {todayLessons.length === 0 ? (
          // Bugun dars yo'q (masalan, yakshanba)
          <View style={styles.empty}>
            <Ionicons name="cafe-outline" size={32} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>Bugun dars yo‘q</Text>
            <Text style={styles.emptyText}>Dam oling yoki mustaqil o‘qishga vaqt ajrating 📚</Text>
          </View>
        ) : (
          <>
            {todayLessons.map((lesson, index) => (
              <LessonRow
                key={lesson.id}
                lesson={lesson}
                nowMinutes={nowMinutes}
                isNext={lesson.id === nextLesson?.id}
                isLast={index === todayLessons.length - 1}
              />
            ))}
            {allFinished && (
              <Text style={styles.doneText}>Bugungi darslar tugadi. Barakalla! 🎉</Text>
            )}
          </>
        )}
      </View>
    </View>
  );
}

type RowProps = {
  lesson: Lesson;
  nowMinutes: number;
  isNext: boolean;
  isLast: boolean;
};

function LessonRow({ lesson, nowMinutes, isNext, isLast }: RowProps) {
  const styles = useStyles();
  const colors = useColors();
  const status = getLessonStatus(lesson, nowMinutes);
  const isNow = status === 'hozir';
  const isDone = status === 'tugadi';

  const start = toMinutes(lesson.start);
  const end = toMinutes(lesson.end);
  // Hozirgi dars necha foiz o'tgani (progress chizig'i uchun)
  const progress = isNow ? (nowMinutes - start) / (end - start) : 0;

  const dotColor = isNow ? colors.blue : isNext ? colors.violet : colors.border;

  return (
    <View style={[styles.row, isDone && styles.rowDone]}>
      {/* Chap ustun: vaqt */}
      <View style={styles.timeCol}>
        <Text style={[styles.timeStart, isNow && { color: colors.blue }]}>{lesson.start}</Text>
        <Text style={styles.timeEnd}>{lesson.end}</Text>
      </View>

      {/* O'rta: vaqt chizig'i (nuqta va vertikal chiziq) */}
      <View style={styles.timeline}>
        <View style={[styles.dot, { backgroundColor: dotColor }]}>
          {isDone && <Ionicons name="checkmark" size={10} color={colors.background} />}
        </View>
        {!isLast && <View style={styles.line} />}
      </View>

      {/* O'ng: dars ma'lumotlari */}
      <View style={[styles.info, isNow && styles.infoNow, isLast && { marginBottom: 0 }]}>
        <View style={styles.titleRow}>
          <Text style={styles.subject} numberOfLines={1}>
            {lesson.subject}
          </Text>
          {isNow && (
            <View style={[styles.statusBadge, { backgroundColor: colors.blue }]}>
              <Text style={styles.statusText}>Hozir</Text>
            </View>
          )}
          {isNext && (
            <View style={[styles.statusBadge, { backgroundColor: colors.violet + '33' }]}>
              <Text style={[styles.statusText, { color: colors.violet }]}>Keyingi</Text>
            </View>
          )}
        </View>

        {/* Xona va o'qituvchi ixtiyoriy — faqat kiritilganlarini ko'rsatamiz */}
        {lesson.room || lesson.teacher ? (
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={13} color={colors.textMuted} />
            <Text style={styles.meta} numberOfLines={1}>
              {[lesson.room, lesson.teacher].filter(Boolean).join(' · ')}
            </Text>
          </View>
        ) : null}

        <Text style={styles.type}>{lesson.type}</Text>

        {isNow && (
          <>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
            </View>
            <Text style={styles.hint}>Tugashiga {formatDuration(end - nowMinutes)} qoldi</Text>
          </>
        )}
        {isNext && (
          <Text style={styles.hint}>{formatDuration(start - nowMinutes)}dan keyin boshlanadi</Text>
        )}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  section: {
    marginBottom: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: textSize.title3,
    fontWeight: '700',
  },
  countBadge: {
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  countText: {
    color: colors.textMuted,
    fontSize: textSize.caption,
    fontWeight: '600',
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    color: colors.blue,
    fontSize: textSize.subhead,
    fontWeight: '600',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  row: {
    flexDirection: 'row',
  },
  rowDone: {
    opacity: 0.45,
  },
  // Vaqt, nuqta va dars nomi bir chiziqda turishi uchun hammasiga
  // bir xil yuqori bo'shliq (spacing.sm) beramiz
  timeCol: {
    width: 48,
    paddingTop: spacing.sm,
  },
  timeStart: {
    color: colors.text,
    fontSize: textSize.subhead,
    fontWeight: '700',
  },
  timeEnd: {
    color: colors.textMuted,
    fontSize: textSize.caption,
    marginTop: 2,
  },
  timeline: {
    width: 24,
    alignItems: 'center',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: radius.full,
    marginTop: spacing.sm + 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  // Har bir dars bloki bir xil ichki bo'shliqqa ega — matnlar bir tekis turadi.
  // "Hozir" darsida faqat fon rangi qo'shiladi.
  info: {
    flex: 1,
    marginBottom: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
  },
  infoNow: {
    backgroundColor: colors.blue + '1A',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  subject: {
    flexShrink: 1,
    color: colors.text,
    fontSize: textSize.callout,
    fontWeight: '700',
  },
  statusBadge: {
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusText: {
    color: colors.onAccent,
    fontSize: textSize.caption2,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  meta: {
    flexShrink: 1,
    color: colors.textMuted,
    fontSize: textSize.footnote,
  },
  type: {
    color: colors.textMuted,
    fontSize: textSize.caption,
    marginTop: 2,
  },
  progressTrack: {
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.blue,
  },
  hint: {
    color: colors.textMuted,
    fontSize: textSize.caption,
    marginTop: 6,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: textSize.body,
    fontWeight: '700',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: textSize.footnote,
    textAlign: 'center',
  },
  doneText: {
    color: colors.green,
    fontSize: textSize.footnote,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: spacing.md,
  },
}));
