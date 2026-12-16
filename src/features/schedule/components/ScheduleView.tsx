// DARS JADVALI ko'rinishi (Reja → Jadval).
// Yuqorida hafta kunlari, pastda tanlangan kundagi darslar.
// Darsni bosish — tahrirlash, "Dars qo'shish" tugmasi — yangi dars.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { FLOATING_BUTTON_SPACE, FloatingButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LessonCard } from '@/features/schedule/components/LessonCard';
import { useScheduleStore } from '@/features/schedule/store';
import { useHeroStore } from '@/features/hero/store';
import { getDayName, getLessonsForDay, WEEK_DAYS } from '@/features/schedule/utils';
import { saveAutoSnapshot } from '@/lib/backup';
import { confirmAction } from '@/lib/confirm';
import { makeStyles, spacing, textSize, typography, useColors } from '@/theme';

const dayOptions = WEEK_DAYS.map((d) => ({ value: d.day, label: d.short }));

export function ScheduleView() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();

  const lessons = useScheduleStore((s) => s.lessons);
  const clearAll = useScheduleStore((s) => s.clearAll);
  const heroConnected = useHeroStore((s) => s.connected);

  // Boshida bugungi kun tanlangan bo'ladi
  const [selectedDay, setSelectedDay] = useState(() => new Date().getDay());
  const dayLessons = useMemo(() => getLessonsForDay(lessons, selectedDay), [lessons, selectedDay]);

  const addLesson = () => router.push({ pathname: '/dars-jadvali/dars', params: { day: String(selectedDay) } });

  const handleClearAll = async () => {
    const ok = await confirmAction({
      title: 'Jadvalni tozalash',
      message: 'Barcha kunlardagi darslar o‘chiriladi. Oldin avtomatik zaxira olinadi (Profil → Sozlamalar).',
      confirmText: 'Tozalash',
    });
    if (!ok) return;
    await saveAutoSnapshot('"Jadvalni tozalash" dan oldin');
    clearAll();
  };

  return (
    <View style={styles.container}>
      <View style={styles.days}>
        <ChipSelect options={dayOptions} value={selectedDay} onChange={setSelectedDay} equalWidth />
      </View>

      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: FLOATING_BUTTON_SPACE }]}>
        <Pressable
          onPress={() => router.push('/universitet/hero')}
          style={({ pressed }) => [styles.photoCard, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
          accessibilityLabel="Universitet tizimidan avtomatik yangilash"
        >
          <View style={styles.photoIcon}>
            <Ionicons name="sync-outline" size={20} color={colors.blue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.photoTitle}>{heroConnected ? 'Hero bilan ulangan' : 'Universitetdan avtomatik (Hero)'}</Text>
            <Text style={styles.photoText}>{heroConnected ? 'Jadval, imtihon va vazifalar o‘zi yangilanadi' : 'Bir marta kiring — jadval har hafta o‘zi keladi'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>

        <Pressable
          onPress={() => router.push('/dars-jadvali/rasmdan')}
          style={({ pressed }) => [styles.photoCard, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
          accessibilityLabel="Jadvalni rasmdan yangilash"
        >
          <View style={styles.photoIcon}>
            <Ionicons name="camera-outline" size={20} color={colors.blue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.photoTitle}>Rasmdan yangilash</Text>
            <Text style={styles.photoText}>Haftalik jadval rasmini yuboring — AI o‘zi to‘ldiradi</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>

        <Text style={styles.dayTitle} accessibilityRole="header">
          {getDayName(selectedDay)}
          <Text style={styles.dayCount}>  ·  {dayLessons.length} ta dars</Text>
        </Text>

        {dayLessons.length === 0 ? (
          <EmptyState
            icon="calendar-clear-outline"
            title="Bu kunda dars yo‘q"
            text="Darslaringizni qo‘shing — bugungi jadval Bosh sahifada ko‘rinadi"
            actionLabel="Dars qo‘shish"
            onAction={addLesson}
          />
        ) : (
          dayLessons.map((lesson) => (
            <LessonCard
              key={lesson.id}
              lesson={lesson}
              onPress={() => router.push({ pathname: '/dars-jadvali/dars', params: { id: lesson.id } })}
            />
          ))
        )}

        {lessons.length > 0 && (
          <Pressable onPress={handleClearAll} style={styles.clearButton} hitSlop={8} accessibilityRole="button">
            <Ionicons name="trash-outline" size={15} color={colors.red} />
            <Text style={styles.clearText}>Butun jadvalni tozalash</Text>
          </Pressable>
        )}
      </ScrollView>

      <FloatingButton title="Dars qo‘shish" onPress={addLesson} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  days: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md },
  list: { paddingHorizontal: spacing.md },
  dayTitle: { ...typography.title2, color: colors.text, marginBottom: spacing.md },
  dayCount: { color: colors.textMuted, fontSize: textSize.callout, fontWeight: '500' },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    marginTop: spacing.lg,
    minHeight: 44,
  },
  clearText: { color: colors.red, fontSize: textSize.footnote, fontWeight: '600' },
  photoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.blue + '40',
    backgroundColor: colors.blue + '0F',
  },
  photoIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blue + '1F' },
  photoTitle: { ...typography.subhead, fontWeight: '700', color: colors.text },
  photoText: { ...typography.footnote, color: colors.textMuted, marginTop: 2 },
}));
