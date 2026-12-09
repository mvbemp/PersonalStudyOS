// SAMARADORLIK MARKAZI — Bugun (maqsadlar + odatlar) · Matritsa (Eisenhower) · Hafta (statistika va tahlil).

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/Button';
import { Card, Notice, ProgressBar, SectionTitle, Stat, toneForPercent, useBlockStyles } from '@/components/ui/Blocks';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { aiJson } from '@/features/ai/request';
import { useFocusStore } from '@/features/focus/store';
import { productivityTips, weeklyStats } from '@/features/productivity/analytics';
import { groupByQuadrant, QUADRANTS } from '@/features/productivity/eisenhower';
import { bestStreak, completionRate, currentStreak, habitsForDay, isScheduled } from '@/features/productivity/habits';
import { periodFor, useProductivityStore } from '@/features/productivity/store';
import { GOAL_SCOPES, type GoalScope } from '@/features/productivity/types';
import { useScheduleStore } from '@/features/schedule/store';
import { useStudyStore } from '@/features/study/store';
import { formatShortDate, fromISODate, todayISO } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { MIN_TOUCH, makeStyles, radius, spacing, touchSlop, typography, useColors } from '@/theme';

type Tab = 'bugun' | 'matritsa' | 'hafta';
const TABS: { value: Tab; label: string }[] = [
  { value: 'bugun', label: 'Bugun' },
  { value: 'matritsa', label: 'Matritsa' },
  { value: 'hafta', label: 'Hafta' },
];
const WEEKDAY = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];

export default function ProductivityScreen() {
  const s = useBlockStyles();
  const [tab, setTab] = useState<Tab>('bugun');
  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <SegmentedControl options={TABS} value={tab} onChange={setTab} accessibilityLabel="Samaradorlik bo‘limi" />
      {tab === 'bugun' ? <TodayTab /> : tab === 'matritsa' ? <MatrixTab /> : <WeekTab />}
    </ScrollView>
  );
}

// ---------- Bugun: maqsadlar va odatlar ----------

function TodayTab() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const today = todayISO();
  const { goals, habits, habitLog, addGoal, toggleGoal, deleteGoal, setGoalProgress, toggleHabitDay } = useProductivityStore(
    useShallow((x) => ({ goals: x.goals, habits: x.habits, habitLog: x.habitLog, addGoal: x.addGoal, toggleGoal: x.toggleGoal, deleteGoal: x.deleteGoal, setGoalProgress: x.setGoalProgress, toggleHabitDay: x.toggleHabitDay })),
  );
  const [scope, setScope] = useState<GoalScope>('kun');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(() => {
    const p = periodFor(scope, today);
    return goals.filter((g) => g.scope === scope && (scope === 'shaxsiy' || g.period === p)).sort((a, b) => Number(a.done) - Number(b.done));
  }, [goals, scope, today]);
  const todays = useMemo(() => habitsForDay(habits, today), [habits, today]);
  const others = useMemo(() => habits.filter((h) => !h.archived && !isScheduled(h, today)), [habits, today]);

  const submit = () => {
    if (!text.trim()) return setError('Maqsadni yozing');
    const id = addGoal({ title: text, scope });
    if (!id) return setError('Bu maqsad allaqachon bor');
    haptics.success();
    setText('');
    setError(null);
  };

  const done = visible.filter((g) => g.done).length;

  return (
    <>
      <SectionTitle>Maqsadlar</SectionTitle>
      <SegmentedControl options={GOAL_SCOPES} value={scope} onChange={setScope} accessibilityLabel="Maqsad davri" />
      <Card>
        {visible.length ? <ProgressBar percent={(done / visible.length) * 100} tone="violet" /> : null}
        {visible.map((g) => (
          <View key={g.id} style={s.row}>
            <Pressable onPress={() => toggleGoal(g.id)} style={styles.check} accessibilityRole="checkbox" accessibilityState={{ checked: g.done }} accessibilityLabel={g.title}>
              <Ionicons name={g.done ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={g.done ? colors.green : colors.textMuted} />
            </Pressable>
            <View style={s.flex}>
              <Text style={[s.text, g.done && styles.doneText]}>{g.title}</Text>
              {g.scope === 'shaxsiy' && !g.done ? (
                <View style={s.row}>
                  <View style={s.flex}>
                    <ProgressBar percent={g.progress} tone="violet" />
                  </View>
                  <Pressable hitSlop={touchSlop(32)} onPress={() => setGoalProgress(g.id, g.progress + 10)} style={styles.small} accessibilityRole="button" accessibilityLabel={`${g.title}: progressni 10% oshirish`}>
                    <Text style={styles.smallText}>+10%</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
            <Pressable onPress={() => deleteGoal(g.id)} style={styles.check} accessibilityRole="button" accessibilityLabel={`${g.title}ni o‘chirish`}>
              <Ionicons name="close" size={18} color={colors.textMuted} />
            </Pressable>
          </View>
        ))}
        <View style={s.row}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={submit}
            placeholder={scope === 'kun' ? 'Bugungi maqsad: 2 ta bob o‘qish' : scope === 'hafta' ? 'Haftalik maqsad: referatni tugatish' : 'Shaxsiy maqsad: IELTS 7.0'}
            placeholderTextColor={colors.textMuted}
            style={[styles.input, s.flex]}
            maxLength={120}
            returnKeyType="done"
            accessibilityLabel="Yangi maqsad"
          />
          <Pressable onPress={submit} style={styles.add} accessibilityRole="button" accessibilityLabel="Maqsad qo‘shish">
            <Ionicons name="add" size={22} color={colors.onAccent} />
          </Pressable>
        </View>
        {error ? <Text style={s.error}>{error}</Text> : null}
      </Card>

      <SectionTitle right={<LinkButton label="Yangi odat" onPress={() => router.push('/odat')} />}>Bugungi odatlar</SectionTitle>
      {habits.filter((h) => !h.archived).length === 0 ? (
        <EmptyState icon="repeat-outline" title="Odatlar yo‘q" text="Kitob o‘qish, sport yoki ingliz tili — har kungi kichik odatlarni belgilang va streakni kuzating" />
      ) : (
        <Card>
          {todays.length === 0 ? <Text style={s.muted}>Bugun rejadagi odat yo‘q</Text> : null}
          {todays.map((h) => {
            const log = habitLog[h.id] ?? [];
            const doneToday = log.includes(today);
            const streak = currentStreak(h, log, today);
            return (
              <View key={h.id} style={s.row}>
                <Pressable
                  onPress={() => {
                    haptics.tap();
                    toggleHabitDay(h.id, today);
                  }}
                  style={styles.check}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: doneToday }}
                  accessibilityLabel={`${h.title}, bugun`}
                >
                  <Ionicons name={doneToday ? 'checkmark-circle' : h.icon} size={26} color={doneToday ? colors.green : colors[h.tone]} />
                </Pressable>
                <Pressable onPress={() => router.push({ pathname: '/odat', params: { id: h.id } })} style={s.flex} accessibilityRole="button" accessibilityLabel={`${h.title}ni tahrirlash`}>
                  <Text style={[s.text, doneToday && styles.doneText]}>{h.title}</Text>
                </Pressable>
                <Text style={styles.streak} accessibilityLabel={`${streak} kunlik streak`}>
                  🔥 {streak}
                </Text>
              </View>
            );
          })}
          {others.map((h) => (
            <Pressable key={h.id} onPress={() => router.push({ pathname: '/odat', params: { id: h.id } })} style={s.row} accessibilityRole="button" accessibilityLabel={`${h.title}ni tahrirlash`}>
              <Ionicons name={h.icon} size={20} color={colors.textMuted} />
              <Text style={[s.muted, s.flex]}>
                {h.title} — bugun dam ({h.days.map((d) => WEEKDAY[d]).join(', ')})
              </Text>
            </Pressable>
          ))}
        </Card>
      )}
    </>
  );
}

// ---------- Eisenhower matritsasi ----------

function MatrixTab() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const tasks = useStudyStore((x) => x.tasks);
  const today = todayISO();
  const groups = useMemo(() => groupByQuadrant(tasks, today), [tasks, today]);
  return (
    <>
      <Notice icon="grid-outline" tone="blue">
        Muhim — yuqori muhimlikdagi vazifa yoki imtihon. Shoshilinch — muddati 2 kun ichida yoki o‘tgan. Muhimlikni vazifani ochib o‘zgartirasiz.
      </Notice>
      {QUADRANTS.map((q) => (
        <Card key={q.value}>
          <View style={s.between}>
            <Text style={[styles.qTitle, { color: colors[q.tone] }]}>{q.title}</Text>
            <Text style={s.muted}>{groups[q.value].length}</Text>
          </View>
          <Text style={s.muted}>{q.hint}</Text>
          {groups[q.value].slice(0, 8).map((t) => (
            <Pressable key={t.id} onPress={() => router.push({ pathname: '/mening-oqishim/vazifa', params: { id: t.id } })} style={styles.taskRow} accessibilityRole="button" accessibilityLabel={`${t.title}. ${q.title}`}>
              <Text style={[s.text, s.flex]} numberOfLines={1}>
                {t.title}
              </Text>
              {t.dueDate ? <Text style={[s.muted, t.dueDate < today && { color: colors.red }]}>{formatShortDate(t.dueDate)}</Text> : null}
            </Pressable>
          ))}
          {groups[q.value].length > 8 ? <Text style={s.muted}>va yana {groups[q.value].length - 8} ta</Text> : null}
        </Card>
      ))}
    </>
  );
}

// ---------- Haftalik statistika va tahlil ----------

function WeekTab() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const today = todayISO();
  const sessions = useFocusStore((x) => x.sessions);
  const tasks = useStudyStore((x) => x.tasks);
  const lessons = useScheduleStore((x) => x.lessons);
  const { habits, habitLog } = useProductivityStore(useShallow((x) => ({ habits: x.habits, habitLog: x.habitLog })));
  const stats = useMemo(() => weeklyStats({ sessions, tasks, lessons, habits, habitLog }, today), [sessions, tasks, lessons, habits, habitLog, today]);
  const tips = useMemo(() => productivityTips(stats, today), [stats, today]);
  const max = Math.max(30, ...stats.days.map((d) => d.focusMinutes));
  const [ai, setAi] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const askAi = async () => {
    setLoading(true);
    setError(null);
    const r = await aiJson<{ text: string }>({
      feature: 'Samaradorlik tahlili',
      data: ['Haftalik raqamlar', 'Fan nomlari'],
      instruction: "Sen talabaning samaradorlik murabbiyisan. O'zbek tilida (lotin) 4-6 gaplik aniq tahlil va 3 ta amaliy tavsiya yoz (Markdown ro'yxat). Faqat berilgan raqamlarga tayan, o'ylab topma.",
      prompt: [
        `Kunlar bo'yicha fokus (daqiqa): ${stats.days.map((d) => `${d.date.slice(5)}=${d.focusMinutes}`).join(', ')}`,
        `Bajarilgan vazifalar: ${stats.totalTasksDone}`,
        `Eng samarali soat: ${stats.bestHour ?? 'noma’lum'}`,
        `Kam vaqt ajratilgan fanlar: ${stats.neglected.map((n) => `${n.subject} (${n.minutes} daq)`).join(', ') || 'yo‘q'}`,
        `Muddati o'tgan vazifalar soni: ${stats.overdue.length}`,
        `Odatlar bajarilishi: ${stats.habitPercent ?? 'odat yo‘q'}%`,
        `O'tgan haftaga nisbatan fokus o'zgarishi: ${stats.focusChange ?? 'noma’lum'}%`,
      ].join('\n'),
      schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
      kind: 'chat',
      maxOutputTokens: 800,
    });
    setLoading(false);
    if (r.ok && typeof r.data.text === 'string' && r.data.text.trim()) setAi(r.data.text.trim().slice(0, 2000));
    else setError(r.ok ? 'AI javobi bo‘sh keldi' : r.error);
  };

  return (
    <>
      <Card style={{ flexDirection: 'row' }}>
        <Stat value={`${Math.round(stats.totalFocus / 6) / 10} soat`} label="o‘qildi (7 kun)" tone="blue" />
        <Stat value={String(stats.totalTasksDone)} label="vazifa bajarildi" tone="green" />
        <Stat value={stats.habitPercent === null ? '—' : `${stats.habitPercent}%`} label="odatlar" tone={toneForPercent(stats.habitPercent)} />
      </Card>

      <SectionTitle>O‘qish vaqti (daqiqa)</SectionTitle>
      <Card>
        <View style={styles.chart} accessible accessibilityLabel={`Oxirgi 7 kun: ${stats.days.map((d) => `${WEEKDAY[fromISODate(d.date).getDay()]} ${d.focusMinutes} daqiqa`).join(', ')}`}>
          {stats.days.map((d) => (
            <View key={d.date} style={styles.barCol}>
              <Text style={styles.barValue}>{d.focusMinutes || ''}</Text>
              <View style={[styles.bar, { height: Math.max(3, (d.focusMinutes / max) * 110), backgroundColor: d.date === today ? colors.violet : colors.blue }]} />
              <Text style={styles.barLabel}>{WEEKDAY[fromISODate(d.date).getDay()]}</Text>
            </View>
          ))}
        </View>
        {stats.focusChange !== null ? <Text style={s.muted}>O‘tgan haftaga nisbatan: {stats.focusChange > 0 ? '+' : ''}{stats.focusChange}%</Text> : null}
      </Card>

      <SectionTitle>Tahlil</SectionTitle>
      <Card>
        <Line label="Eng samarali vaqt" value={stats.bestHour === null ? 'ma’lumot kam' : `${String(stats.bestHour).padStart(2, '0')}:00 atrofida`} />
        <Line label="Kam vaqt ajratilgan fanlar" value={stats.neglected.length ? stats.neglected.map((n) => n.subject).join(', ') : 'yo‘q'} />
        <Line label="Muddati o‘tgan vazifalar" value={String(stats.overdue.length)} />
        <HabitTable />
      </Card>

      {tips.length ? (
        <Card>
          {tips.map((t) => (
            <View key={t} style={s.row}>
              <Ionicons name="bulb-outline" size={18} color={colors.amber} />
              <Text style={[s.text, s.flex]}>{t}</Text>
            </View>
          ))}
        </Card>
      ) : null}

      {ai ? (
        <Card>
          <Text style={s.title}>AI tahlili</Text>
          <Text style={s.text}>{ai}</Text>
          <Text style={s.muted}>AI taklifi — tekshirib ko‘ring.</Text>
        </Card>
      ) : null}
      {error ? <Text style={s.error}>{error}</Text> : null}
      {loading ? <ActivityIndicator color={colors.violet} /> : <Button title="AI tahlilini olish" variant="secondary" icon="sparkles-outline" onPress={askAi} />}
      <Text style={s.muted}>AI’ga faqat yuqoridagi raqamlar va fan nomlari yuboriladi.</Text>
    </>
  );
}

function HabitTable() {
  const s = useBlockStyles();
  const today = todayISO();
  const { habits, habitLog } = useProductivityStore(useShallow((x) => ({ habits: x.habits, habitLog: x.habitLog })));
  const active = habits.filter((h) => !h.archived);
  if (!active.length) return null;
  return (
    <>
      <Text style={[s.title, { marginTop: spacing.sm }]}>Odatlar (7 kun)</Text>
      {active.map((h) => {
        const log = habitLog[h.id] ?? [];
        const r = completionRate(h, log, today, 7);
        return <Line key={h.id} label={h.title} value={`${r.done}/${r.planned} · 🔥 ${currentStreak(h, log, today)} · eng uzun ${bestStreak(h, log)}`} />;
      })}
    </>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  const s = useBlockStyles();
  return (
    <View style={s.between}>
      <Text style={[s.muted, s.flex]}>{label}</Text>
      <Text style={[s.text, { flexShrink: 1, textAlign: 'right' }]}>{value}</Text>
    </View>
  );
}

function LinkButton({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={label}>
      <Text style={styles.link}>+ {label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  check: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', marginLeft: -spacing.sm },
  doneText: { color: colors.textMuted, textDecorationLine: 'line-through' },
  input: { ...typography.body, color: colors.text, backgroundColor: colors.surfaceLight, borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: MIN_TOUCH },
  add: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: radius.md, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  small: { paddingHorizontal: spacing.sm, minHeight: 32, justifyContent: 'center', borderRadius: radius.sm, backgroundColor: colors.violet + '1F' },
  smallText: { ...typography.caption, fontWeight: '700', color: colors.violet },
  streak: { ...typography.subhead, fontWeight: '700', color: colors.amber },
  link: { ...typography.subhead, fontWeight: '600', color: colors.blue },
  qTitle: { ...typography.headline },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: MIN_TOUCH - 8, borderTopWidth: 1, borderTopColor: colors.border },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 150, paddingTop: spacing.sm },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  bar: { width: 18, borderRadius: radius.xs },
  barValue: { ...typography.caption, color: colors.textMuted },
  barLabel: { ...typography.caption, color: colors.textMuted },
}));
