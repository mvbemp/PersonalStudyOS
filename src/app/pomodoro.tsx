// POMODORO TAYMERI — 25 daqiqa fokus → 5 daqiqa tanaffus (o'zgartirish mumkin).
// Ilova yopilsa ham vaqt to'g'ri hisoblanadi, tugaganda bildirishnoma keladi.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { FieldLabel } from '@/components/form/TextField';
import { minutesOn } from '@/features/focus/stats';
import { useFocusStore } from '@/features/focus/store';
import { formatMinutes } from '@/features/planner/utils';
import { useScheduleStore } from '@/features/schedule/store';
import { todayISO } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { MIN_TOUCH, makeStyles, radius, readableWidth, spacing, textSize, typography, useColors } from '@/theme';

const PRESETS = [
  { value: '25-5', label: '25 / 5' },
  { value: '50-10', label: '50 / 10' },
  { value: '15-3', label: '15 / 3' },
] as const;

// Taymer ishlayotganda har soniyada joriy vaqtni yangilash
function useClock(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

const mmss = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

export default function PomodoroScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const f = useFocusStore();
  const lessons = useScheduleStore((s) => s.lessons);
  const subjects = useMemo(() => [...new Set(lessons.map((l) => l.subject))].sort().map((s) => ({ value: s, label: s })), [lessons]);

  const t = f.timer;
  const now = useClock(t.status === 'running');
  const remaining = t.status === 'running' ? t.endsAt - now : t.status === 'paused' ? t.remainingMs : f.focusMinutes * 60_000;
  const total = t.status === 'idle' ? f.focusMinutes * 60_000 : t.durationMs;
  const progress = 1 - Math.max(0, remaining) / total;
  const phase = t.status === 'idle' ? 'fokus' : t.phase;
  const accent = phase === 'fokus' ? colors.red : colors.green;

  // Vaqt tugadi — avtomatik keyingi bosqich
  useEffect(() => {
    if (t.status === 'running' && remaining <= 0) {
      haptics.success();
      f.complete();
    }
  }, [t.status, remaining, f]);

  const today = minutesOn(f.sessions, todayISO());

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.timerCard} accessible accessibilityRole="timer" accessibilityLabel={`${phase === 'fokus' ? 'Fokus' : 'Tanaffus'}: ${mmss(remaining)} qoldi`}>
        <Text style={[styles.phase, { color: accent }]}>{phase === 'fokus' ? '🎯 Fokus' : '☕ Tanaffus'}</Text>
        <Text style={styles.time}>{mmss(remaining)}</Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(progress * 100)}%`, backgroundColor: accent }]} />
        </View>
        {f.subject ? <Text style={styles.subject}>{f.subject}</Text> : null}
      </View>

      <View style={styles.controls}>
        {t.status === 'idle' && <Control icon="play" label="Boshlash" color={colors.blue} onPress={() => (haptics.tap(), f.start('fokus'))} />}
        {t.status === 'running' && <Control icon="pause" label="Pauza" color={colors.blue} onPress={() => (haptics.tap(), f.pause())} />}
        {t.status === 'paused' && <Control icon="play" label="Davom etish" color={colors.blue} onPress={() => (haptics.tap(), f.resume())} />}
        {t.status !== 'idle' && (
          <>
            <Control icon="play-skip-forward" label="O‘tkazish" color={colors.textMuted} onPress={() => f.complete()} />
            <Control icon="stop" label="To‘xtatish" color={colors.red} onPress={() => (haptics.warning(), f.reset())} />
          </>
        )}
      </View>

      {t.status === 'idle' && (
        <>
          <FieldLabel>Davomiylik (fokus / tanaffus, daqiqa)</FieldLabel>
          <ChipSelect
            options={PRESETS}
            value={`${f.focusMinutes}-${f.breakMinutes}`}
            onChange={(v) => {
              const [a, b] = v.split('-').map(Number);
              f.setDurations(a, b);
            }}
          />
          {subjects.length > 0 && (
            <>
              <FieldLabel style={{ marginTop: spacing.md }}>Fan (statistika uchun)</FieldLabel>
              <ChipSelect options={[{ value: '', label: 'Fansiz' }, ...subjects]} value={f.subject} onChange={f.setSubject} />
            </>
          )}
        </>
      )}

      <Pressable onPress={() => router.push('/statistika')} style={styles.today} accessibilityRole="button">
        <Ionicons name="stats-chart-outline" size={20} color={colors.green} />
        <Text style={styles.todayText}>Bugun o‘qildi: {formatMinutes(today)}</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>
    </ScrollView>
  );
}

function Control({ icon, label, color, onPress }: { icon: 'play' | 'pause' | 'stop' | 'play-skip-forward'; label: string; color: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.control, pressed && { opacity: 0.7 }]} accessibilityRole="button" accessibilityLabel={label}>
      <View style={[styles.controlIcon, { backgroundColor: color + '1F' }]}>
        <Ionicons name={icon} size={26} color={color} />
      </View>
      <Text style={styles.controlLabel}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { ...readableWidth, padding: spacing.md, paddingBottom: spacing.xl * 2 },
  timerCard: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
  phase: { ...typography.headline },
  time: { fontSize: textSize.hero, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'], marginVertical: spacing.sm },
  track: { alignSelf: 'stretch', height: 8, borderRadius: radius.full, backgroundColor: colors.surfaceLight, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.full },
  subject: { ...typography.subhead, color: colors.textMuted, marginTop: spacing.md },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xl, marginVertical: spacing.lg },
  control: { alignItems: 'center', gap: 6, minWidth: MIN_TOUCH },
  controlIcon: { width: 64, height: 64, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  controlLabel: { ...typography.caption, color: colors.text },
  today: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginTop: spacing.lg, minHeight: MIN_TOUCH + 8 },
  todayText: { ...typography.callout, color: colors.text, flex: 1 },
}));
