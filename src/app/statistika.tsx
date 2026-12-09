// O'QISH STATISTIKASI — Pomodoro seanslari asosida.

import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { bySubject, lastDays, minutesOn, streak } from '@/features/focus/stats';
import { useFocusStore } from '@/features/focus/store';
import { formatMinutes } from '@/features/planner/utils';
import { useRouter } from 'expo-router';
import { addDaysISO, fromISODate, todayISO } from '@/lib/dates';
import { makeStyles, radius, readableWidth, spacing, typography } from '@/theme';

const SHORT = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];

export default function StatsScreen() {
  const styles = useStyles();
  const router = useRouter();
  const sessions = useFocusStore((s) => s.sessions);

  const today = todayISO();
  const days = useMemo(() => lastDays(sessions), [sessions]);
  const week = days.reduce((s, d) => s + d.minutes, 0);
  const max = Math.max(60, ...days.map((d) => d.minutes));
  const subjects = useMemo(() => bySubject(sessions, addDaysISO(-29), today), [sessions, today]);
  const subjectMax = Math.max(1, ...subjects.map((s) => s.minutes));
  const series = streak(sessions);

  if (sessions.length === 0) {
    return (
      <View style={[styles.container, { padding: spacing.md }]}>
        <EmptyState
          icon="stats-chart-outline"
          tone="green"
          title="Hali statistika yo‘q"
          text="Pomodoro taymeri bilan o‘qing — sarflangan vaqt shu yerda kunlar va fanlar bo‘yicha ko‘rinadi"
          actionLabel="Pomodoro boshlash"
          onAction={() => router.replace('/pomodoro')}
        />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.tiles}>
        <Tile value={formatMinutes(minutesOn(sessions, today))} label="Bugun" />
        <Tile value={formatMinutes(week)} label="7 kunda" />
        <Tile value={`${series} kun`} label="Ketma-ket" />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle} accessibilityRole="header">
          Oxirgi 7 kun
        </Text>
        <View style={styles.chart} accessible accessibilityLabel={`Oxirgi 7 kun: ${days.map((d) => `${SHORT[fromISODate(d.date).getDay()]} ${d.minutes} daqiqa`).join(', ')}`}>
          {days.map((d) => (
            <View key={d.date} style={styles.col}>
              <Text style={styles.colValue}>{d.minutes ? d.minutes : ''}</Text>
              <View style={styles.colTrack}>
                <View style={[styles.colFill, { height: `${(d.minutes / max) * 100}%` }, d.date === today && styles.colToday]} />
              </View>
              <Text style={[styles.colLabel, d.date === today && styles.colLabelToday]}>{SHORT[fromISODate(d.date).getDay()]}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.caption}>daqiqalarda</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle} accessibilityRole="header">
          Fanlar bo‘yicha (30 kun)
        </Text>
        {subjects.map((s) => (
          <View key={s.subject} style={styles.subjectRow} accessible accessibilityLabel={`${s.subject}: ${formatMinutes(s.minutes)}`}>
            <View style={styles.subjectHead}>
              <Text style={styles.subjectName}>{s.subject}</Text>
              <Text style={styles.caption}>{formatMinutes(s.minutes)}</Text>
            </View>
            <View style={styles.hTrack}>
              <View style={[styles.hFill, { width: `${(s.minutes / subjectMax) * 100}%` }]} />
            </View>
          </View>
        ))}
      </View>

      <Button title="Pomodoro" icon="timer-outline" variant="secondary" onPress={() => router.push('/pomodoro')} />
    </ScrollView>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { ...readableWidth, padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  tile: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  tileValue: { ...typography.title3, color: colors.text },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  cardTitle: { ...typography.headline, color: colors.text, marginBottom: spacing.md },
  caption: { ...typography.caption, color: colors.textMuted },
  chart: { flexDirection: 'row', height: 150, gap: spacing.sm, alignItems: 'flex-end' },
  col: { flex: 1, alignItems: 'center', height: '100%' },
  colValue: { ...typography.caption, color: colors.textMuted, height: 16 },
  colTrack: { flex: 1, width: '70%', justifyContent: 'flex-end' },
  colFill: { width: '100%', borderRadius: radius.full, backgroundColor: colors.blue + '88', minHeight: 2 },
  colToday: { backgroundColor: colors.blue },
  colLabel: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  colLabelToday: { color: colors.blue, fontWeight: '700' },
  subjectRow: { marginBottom: spacing.md },
  subjectHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  subjectName: { ...typography.subhead, color: colors.text },
  hTrack: { height: 8, borderRadius: radius.full, backgroundColor: colors.surfaceLight, overflow: 'hidden' },
  hFill: { height: '100%', borderRadius: radius.full, backgroundColor: colors.green },
}));
