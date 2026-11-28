// DARS JADVALI ekrani.
// Yuqorida hafta kunlari, pastda tanlangan kundagi darslar.
// Darsni bosish — tahrirlash, "Dars qo'shish" tugmasi — yangi dars.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChipSelect } from '@/components/form/ChipSelect';
import { makeStyles, radius, spacing, useColors } from '@/theme';
import { LessonCard } from '@/features/schedule/components/LessonCard';
import { useScheduleStore } from '@/features/schedule/store';
import { getDayName, getLessonsForDay, WEEK_DAYS } from '@/features/schedule/utils';
import { confirmAction } from '@/lib/confirm';

const dayOptions = WEEK_DAYS.map((d) => ({ value: d.day, label: d.short }));

export default function ScheduleScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const lessons = useScheduleStore((s) => s.lessons);
  const clearAll = useScheduleStore((s) => s.clearAll);

  // Boshida bugungi kun tanlangan bo'ladi
  const [selectedDay, setSelectedDay] = useState(() => new Date().getDay());
  const dayLessons = useMemo(
    () => getLessonsForDay(lessons, selectedDay),
    [lessons, selectedDay],
  );

  const handleClearAll = async () => {
    const ok = await confirmAction({
      title: 'Jadvalni tozalash',
      message: 'Barcha kunlardagi darslar o‘chiriladi. Buni qaytarib bo‘lmaydi.',
      confirmText: 'Tozalash',
    });
    if (ok) clearAll();
  };

  return (
    <View style={styles.container}>
      <View style={styles.days}>
        <ChipSelect options={dayOptions} value={selectedDay} onChange={setSelectedDay} equalWidth />
      </View>

      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: 120 + insets.bottom }]}>
        <Text style={styles.dayTitle}>
          {getDayName(selectedDay)}
          <Text style={styles.dayCount}>  ·  {dayLessons.length} ta dars</Text>
        </Text>

        {dayLessons.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="calendar-clear-outline" size={36} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>Bu kunda dars yo‘q</Text>
            <Text style={styles.emptyText}>Pastdagi tugma orqali dars qo‘shing</Text>
          </View>
        ) : (
          dayLessons.map((lesson) => (
            <LessonCard
              key={lesson.id}
              lesson={lesson}
              onPress={() =>
                router.push({ pathname: '/dars-jadvali/dars', params: { id: lesson.id } })
              }
            />
          ))
        )}

        {lessons.length > 0 && (
          <Pressable onPress={handleClearAll} style={styles.clearButton} hitSlop={8}>
            <Ionicons name="trash-outline" size={15} color={colors.red} />
            <Text style={styles.clearText}>Butun jadvalni tozalash</Text>
          </Pressable>
        )}
      </ScrollView>

      {/* Pastdagi asosiy tugma */}
      <Pressable
        onPress={() =>
          router.push({ pathname: '/dars-jadvali/dars', params: { day: String(selectedDay) } })
        }
        style={({ pressed }) => [
          styles.addButton,
          { bottom: spacing.md + insets.bottom },
          pressed && { opacity: 0.85 },
        ]}
        accessibilityRole="button"
      >
        <Ionicons name="add" size={22} color={colors.onAccent} />
        <Text style={styles.addText}>Dars qo‘shish</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  days: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  list: {
    paddingHorizontal: spacing.md,
  },
  dayTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: spacing.md,
  },
  dayCount: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '500',
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    marginTop: spacing.lg,
  },
  clearText: {
    color: colors.red,
    fontSize: 13,
    fontWeight: '600',
  },
  addButton: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.blue,
    borderRadius: radius.lg,
    paddingVertical: 16,
  },
  addText: {
    color: colors.onAccent,
    fontSize: 16,
    fontWeight: '700',
  },
}));
