// BOSH SAHIFA KARTOCHKALARI: kunlik hisobot (qisqa) va bugungi odatlar/maqsadlar.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { Card, ProgressBar } from '@/components/ui/Blocks';
import { buildEvening, buildMorning } from '@/features/briefing/build';
import { useBriefingData } from '@/features/briefing/useBriefingData';
import { currentStreak, habitsForDay } from '@/features/productivity/habits';
import { periodFor, useProductivityStore } from '@/features/productivity/store';
import { haptics } from '@/lib/haptics';
import { makeStyles, MIN_TOUCH, spacing, typography, useColors } from '@/theme';

export function BriefingCard({ now }: { now: Date }) {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const data = useBriefingData();
  const evening = now.getHours() >= 16;
  const minuteKey = Math.floor(now.getTime() / 600_000); // 10 daqiqada bir qayta hisoblanadi
  const text = useMemo(() => {
    const d = new Date(minuteKey * 600_000);
    if (evening) {
      const r = buildEvening(data, d, false);
      return `Bugun ${r.completed.length} ta vazifa bajarildi, ${r.focusMinutes} daqiqa o‘qildi. Ko‘rsatkich: ${r.score}/100`;
    }
    const r = buildMorning(data, d, false);
    const parts = [`${r.lessons.length} ta dars`, `${r.dueToday.length} ta vazifa`];
    if (r.overdue.length) parts.push(`${r.overdue.length} ta kechikkan`);
    if (r.exams[0]) parts.push(`imtihonga ${r.exams[0].days} kun`);
    return `Bugun: ${parts.join(', ')}.`;
  }, [data, evening, minuteKey]);

  return (
    <Card onPress={() => router.push({ pathname: '/kunlik-hisobot', params: { tur: evening ? 'kechqurun' : 'ertalab' } })} label={`${evening ? 'Kechki' : 'Ertalabki'} hisobot. ${text}`}>
      <View style={styles.row}>
        <Ionicons name={evening ? 'moon-outline' : 'sunny-outline'} size={22} color={evening ? colors.violet : colors.amber} />
        <Text style={styles.title}>{evening ? 'Kun yakuni' : 'Ertalabki hisobot'}</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </View>
      <Text style={styles.text}>{text}</Text>
    </Card>
  );
}

export function HabitsCard({ now }: { now: Date }) {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const { habits, habitLog, goals, toggleHabitDay, toggleGoal } = useProductivityStore(
    useShallow((x) => ({ habits: x.habits, habitLog: x.habitLog, goals: x.goals, toggleHabitDay: x.toggleHabitDay, toggleGoal: x.toggleGoal })),
  );
  const todays = useMemo(() => habitsForDay(habits, today), [habits, today]);
  const dayGoals = useMemo(() => goals.filter((g) => g.scope === 'kun' && g.period === periodFor('kun', today)), [goals, today]);
  const total = todays.length + dayGoals.length;
  const done = todays.filter((h) => (habitLog[h.id] ?? []).includes(today)).length + dayGoals.filter((g) => g.done).length;

  return (
    <Card>
      <Pressable onPress={() => router.push('/samaradorlik')} style={styles.row} accessibilityRole="button" accessibilityLabel={`Odatlar va maqsadlar: ${done} / ${total}`}>
        <Ionicons name="flag-outline" size={22} color={colors.blue} />
        <Text style={styles.title}>Odatlar va maqsadlar</Text>
        <Text style={styles.count}>{total ? `${done}/${total}` : ''}</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>
      {total === 0 ? (
        <Text style={styles.text}>Bugun uchun maqsad yoki odat qo‘shing — kichik qadamlar katta natija beradi.</Text>
      ) : (
        <>
          <ProgressBar percent={(done / total) * 100} tone="green" />
          {todays.slice(0, 4).map((h) => {
            const log = habitLog[h.id] ?? [];
            const on = log.includes(today);
            return (
              <Pressable
                key={h.id}
                onPress={() => {
                  haptics.tap();
                  toggleHabitDay(h.id, today);
                }}
                style={styles.item}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={h.title}
              >
                <Ionicons name={on ? 'checkmark-circle' : h.icon} size={22} color={on ? colors.green : colors[h.tone]} />
                <Text style={[styles.itemText, on && styles.done]}>{h.title}</Text>
                <Text style={styles.streak}>🔥 {currentStreak(h, log, today)}</Text>
              </Pressable>
            );
          })}
          {dayGoals.slice(0, 3).map((g) => (
            <Pressable key={g.id} onPress={() => toggleGoal(g.id)} style={styles.item} accessibilityRole="checkbox" accessibilityState={{ checked: g.done }} accessibilityLabel={g.title}>
              <Ionicons name={g.done ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={g.done ? colors.green : colors.violet} />
              <Text style={[styles.itemText, g.done && styles.done]}>{g.title}</Text>
            </Pressable>
          ))}
        </>
      )}
    </Card>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { ...typography.headline, color: colors.text, flex: 1 },
  count: { ...typography.subhead, fontWeight: '700', color: colors.green },
  text: { ...typography.subhead, color: colors.textMuted, lineHeight: 20 },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: MIN_TOUCH - 4 },
  itemText: { ...typography.callout, color: colors.text, flex: 1 },
  done: { color: colors.textMuted, textDecorationLine: 'line-through' },
  streak: { ...typography.footnote, fontWeight: '700', color: colors.amber },
}));
