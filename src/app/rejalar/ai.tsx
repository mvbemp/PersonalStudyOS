// AI KUNLIK REJA — AI taklif qiladi, siz ko'rib chiqasiz, tasdiqlasangizgina saqlanadi.
// Internet kerak (Gemini). Internet bo'lmasa — tushunarli xabar; qolgan rejalashtirish internetsiz ishlaydi.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { AiAvatar } from '@/components/AiAvatar';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { generateDayPlan, type DayPlanProposal } from '@/features/planner/aiPlan';
import { usePlannerStore } from '@/features/planner/store';
import { findFreeSlots, formatMinutes, getOccurrences } from '@/features/planner/utils';
import { useScheduleStore } from '@/features/schedule/store';
import { toMinutes } from '@/features/schedule/utils';
import { useStudyStore } from '@/features/study/store';
import { confirmAction } from '@/lib/confirm';
import { addDaysISO, formatUzbekDate, fromISODate, todayISO } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { getApiKey } from '@/lib/secureKey';
import { makeStyles, MIN_TOUCH, radius, readableWidth, spacing, typography, useColors } from '@/theme';
import { closeScreen } from '@/lib/navigation';

type Day = 'bugun' | 'ertaga';

export default function AiPlanScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const lessons = useScheduleStore((s) => s.lessons);
  const tasks = useStudyStore((s) => s.tasks);
  const events = usePlannerStore((s) => s.events);
  const addEvents = usePlannerStore((s) => s.addEvents);

  const [day, setDay] = useState<Day>('bugun');
  const date = day === 'bugun' ? todayISO() : addDaysISO(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<DayPlanProposal | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const busy = useMemo(() => getOccurrences(date, date, { lessons, tasks, events }), [date, lessons, tasks, events]);
  const free = useMemo(() => {
    const now = new Date();
    return findFreeSlots(busy, { nowMinutes: day === 'bugun' ? now.getHours() * 60 + now.getMinutes() + 10 : undefined });
  }, [busy, day]);

  const generate = async () => {
    setError(null);
    setProposal(null);
    const key = await getApiKey();
    if (!key) {
      setError('AI uchun Sozlamalarda Gemini API kalitini kiriting.');
      return;
    }
    setLoading(true);
    const res = await generateDayPlan(key, date, busy, free, tasks);
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      haptics.error();
      return;
    }
    haptics.success();
    setProposal(res.proposal);
    setSelected(new Set(res.proposal.blocks.map((_, i) => i)));
  };

  const toggle = (i: number) => {
    haptics.select();
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  const save = async () => {
    if (!proposal) return;
    const chosen = proposal.blocks.filter((_, i) => selected.has(i));
    const ok = await confirmAction({
      title: 'Rejani saqlash',
      message: `${chosen.length} ta blok ${formatUzbekDate(fromISODate(proposal.date))} kalendariga qo‘shiladi. Keyin istalganini tahrirlash yoki o‘chirish mumkin.`,
      confirmText: 'Saqlash',
      destructive: false,
    });
    if (!ok) return;
    addEvents(
      chosen.map((b) => ({
        title: b.title,
        date: proposal.date,
        start: b.start,
        end: b.end,
        note: b.note,
        repeat: 'none',
        reminder: 5,
        source: 'ai',
      })),
    );
    haptics.success();
    closeScreen(router, '/reja');
  };

  const chosenMinutes = proposal ? proposal.blocks.filter((_, i) => selected.has(i)).reduce((s, b) => s + toMinutes(b.end) - toMinutes(b.start), 0) : 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.intro}>
        <AiAvatar size={56} rounded={16} />
        <Text style={styles.introText}>
          AI darslaringiz, vazifalaringiz va imtihonlaringizni hisobga olib, bo‘sh vaqtlaringizga reja tuzadi. Siz tasdiqlamaguningizcha hech narsa saqlanmaydi.
        </Text>
      </View>

      <SegmentedControl
        options={[
          { value: 'bugun', label: 'Bugun' },
          { value: 'ertaga', label: 'Ertaga' },
        ]}
        value={day}
        onChange={(v) => {
          setDay(v);
          setProposal(null);
          setError(null);
        }}
        accessibilityLabel="Qaysi kun uchun"
      />

      <Text style={styles.meta}>
        {formatUzbekDate(fromISODate(date))} · bo‘sh vaqt: {free.length ? formatMinutes(free.reduce((s, f) => s + f.minutes, 0)) : 'yo‘q'}
      </Text>

      {!proposal && !loading && <Button title="Rejani tuzish" icon="sparkles" onPress={generate} disabled={free.length === 0} />}

      {loading && (
        <View style={{ gap: spacing.sm }} accessible accessibilityLabel="AI reja tuzmoqda">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={60} rounded={radius.md} />
          ))}
          <Text style={styles.meta}>AI reja tuzmoqda...</Text>
        </View>
      )}

      {error && (
        <View style={styles.error} accessibilityRole="alert">
          <Ionicons name="cloud-offline-outline" size={18} color={colors.red} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {proposal && (
        <>
          {proposal.summary ? <Text style={styles.summary}>{proposal.summary}</Text> : null}
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Taklif · tanlang
          </Text>
          {proposal.blocks.map((b, i) => {
            const on = selected.has(i);
            return (
              <Pressable
                key={`${b.start}-${i}`}
                onPress={() => toggle(i)}
                style={[styles.block, !on && styles.blockOff]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${b.start} dan ${b.end} gacha: ${b.title}`}
              >
                <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? colors.green : colors.textMuted} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.blockTime}>
                    {b.start}–{b.end}
                  </Text>
                  <Text style={styles.blockTitle}>{b.title}</Text>
                  {b.note ? <Text style={styles.blockNote}>{b.note}</Text> : null}
                </View>
              </Pressable>
            );
          })}
          {proposal.rejected > 0 && (
            <Text style={styles.meta}>{proposal.rejected} ta blok darslar/band vaqtga to‘g‘ri kelmagani uchun olib tashlandi.</Text>
          )}
          <Button
            title={`Saqlash (${selected.size}) · ${formatMinutes(chosenMinutes)}`}
            icon="checkmark"
            onPress={save}
            disabled={selected.size === 0}
            style={{ marginTop: spacing.md }}
          />
          <Button title="Qayta tuzish" icon="refresh" variant="secondary" onPress={generate} style={{ marginTop: spacing.sm }} />
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { ...readableWidth, padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  intro: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  introText: { ...typography.footnote, color: colors.textMuted, flex: 1, lineHeight: 19 },
  meta: { ...typography.footnote, color: colors.textMuted },
  sectionTitle: { ...typography.headline, color: colors.text },
  summary: { ...typography.callout, color: colors.text, lineHeight: 22 },
  error: { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.red + '1A', borderRadius: radius.md, padding: spacing.md },
  errorText: { ...typography.subhead, color: colors.red, flex: 1 },
  block: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, minHeight: MIN_TOUCH + 16 },
  blockOff: { opacity: 0.55 },
  blockTime: { ...typography.caption, color: colors.violet, fontWeight: '700' },
  blockTitle: { ...typography.callout, fontWeight: '600', color: colors.text, marginTop: 2 },
  blockNote: { ...typography.footnote, color: colors.textMuted, marginTop: 2 },
}));
