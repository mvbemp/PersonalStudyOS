// SMART PLANNER KALENDARI — Kun / Hafta / Oy.
// Darslar, vazifalar, imtihonlar va shaxsiy rejalar bitta joyda. Internetsiz ishlaydi.

import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { FLOATING_BUTTON_SPACE, FloatingButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { IconName } from '@/constants/modules';
import { useScheduleStore } from '@/features/schedule/store';
import { WEEK_DAYS } from '@/features/schedule/utils';
import { useStudyStore } from '@/features/study/store';
import { useNow } from '@/hooks/useNow';
import { addDaysISO, formatShortDate, formatUzbekDate, fromISODate, MONTHS, toISODate } from '@/lib/dates';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors, type Tone } from '@/theme';
import { usePlannerStore } from '../store';
import type { Occurrence } from '../types';
import { examCountdowns, findFreeSlots, formatMinutes, getOccurrences, monthMatrix, weekDates } from '../utils';
import { OccurrenceRow, TYPE_STYLE } from './OccurrenceRow';

type Mode = 'kun' | 'hafta' | 'oy';

const SHORT = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];

const TOOLS: { label: string; icon: IconName; tone: Tone; href: Href }[] = [
  { label: 'AI reja', icon: 'sparkles', tone: 'violet', href: '/rejalar/ai' },
  { label: 'Kunlik hisobot', icon: 'sunny-outline', tone: 'amber', href: '/kunlik-hisobot' },
  { label: 'Odat va maqsad', icon: 'flag-outline', tone: 'blue', href: '/samaradorlik' },
  { label: 'Pomodoro', icon: 'timer-outline', tone: 'red', href: '/pomodoro' },
  { label: 'Statistika', icon: 'stats-chart-outline', tone: 'green', href: '/statistika' },
  { label: 'Eslatmalar', icon: 'notifications-outline', tone: 'amber', href: '/bildirishnomalar' },
];

export function CalendarView() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const now = useNow();
  const today = toISODate(now);

  const lessons = useScheduleStore((s) => s.lessons);
  const tasks = useStudyStore((s) => s.tasks);
  const events = usePlannerStore((s) => s.events);
  const data = useMemo(() => ({ lessons, tasks, events }), [lessons, tasks, events]);

  const [mode, setMode] = useState<Mode>('kun');
  const [date, setDate] = useState(today);

  const shift = (dir: 1 | -1) => {
    const d = fromISODate(date);
    if (mode === 'kun') setDate(addDaysISO(dir, d));
    else if (mode === 'hafta') setDate(addDaysISO(7 * dir, d));
    else setDate(toISODate(new Date(d.getFullYear(), d.getMonth() + dir, 1)));
  };

  const week = weekDates(date);
  const d = fromISODate(date);
  const title =
    mode === 'kun'
      ? formatUzbekDate(d)
      : mode === 'hafta'
        ? `${formatShortDate(week[0])} – ${formatShortDate(week[6])}`
        : `${MONTHS[d.getMonth()][0].toUpperCase()}${MONTHS[d.getMonth()].slice(1)} ${d.getFullYear()}`;

  const dayItems = useMemo(() => getOccurrences(date, date, data), [date, data]);
  const exams = useMemo(() => examCountdowns(tasks, today).slice(0, 5), [tasks, today]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: FLOATING_BUTTON_SPACE }]}>
        <SegmentedControl
          options={[
            { value: 'kun', label: 'Kun' },
            { value: 'hafta', label: 'Hafta' },
            { value: 'oy', label: 'Oy' },
          ]}
          value={mode}
          onChange={setMode}
          accessibilityLabel="Kalendar ko‘rinishi"
        />

        {/* Sana boshqaruvi */}
        <View style={styles.nav}>
          <Pressable onPress={() => shift(-1)} style={styles.navBtn} accessibilityRole="button" accessibilityLabel="Oldingi">
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.navTitle} accessibilityRole="header" numberOfLines={1}>
            {title}
          </Text>
          {date !== today ? (
            <Pressable onPress={() => setDate(today)} style={styles.todayBtn} accessibilityRole="button">
              <Text style={styles.todayText}>Bugun</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => shift(1)} style={styles.navBtn} accessibilityRole="button" accessibilityLabel="Keyingi">
            <Ionicons name="chevron-forward" size={22} color={colors.text} />
          </Pressable>
        </View>

        {/* Asboblar */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tools}>
          {TOOLS.map((t) => (
            <Pressable
              key={t.label}
              onPress={() => router.push(t.href)}
              style={({ pressed }) => [styles.tool, pressed && { opacity: 0.7 }]}
              accessibilityRole="button"
            >
              <Ionicons name={t.icon} size={16} color={colors[t.tone]} />
              <Text style={styles.toolText}>{t.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Imtihonlargacha */}
        {exams.length > 0 && mode !== 'oy' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.exams}>
            {exams.map(({ task, days }) => (
              <Pressable
                key={task.id}
                onPress={() => router.push({ pathname: '/mening-oqishim/vazifa', params: { id: task.id } })}
                style={styles.exam}
                accessibilityRole="button"
                accessibilityLabel={`Imtihon: ${task.title}. ${days === 0 ? 'Bugun' : `${days} kun qoldi`}`}
              >
                <Text style={[styles.examDays, { color: days <= 2 ? colors.red : colors.violet }]}>{days === 0 ? 'Bugun' : `${days}`}</Text>
                <Text style={styles.examUnit}>{days === 0 ? 'imtihon' : 'kun qoldi'}</Text>
                <Text style={styles.examTitle} numberOfLines={1}>
                  {task.title}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {mode === 'kun' && <DayView date={date} items={dayItems} isToday={date === today} nowMinutes={now.getHours() * 60 + now.getMinutes()} />}
        {mode === 'hafta' && (
          <WeekView
            week={week}
            data={data}
            today={today}
            onOpenDay={(iso) => {
              setDate(iso);
              setMode('kun');
            }}
          />
        )}
        {mode === 'oy' && <MonthView date={date} data={data} today={today} onSelect={setDate} />}
      </ScrollView>

      <FloatingButton title="Reja qo‘shish" onPress={() => router.push({ pathname: '/rejalar/reja', params: { date } })} />
    </View>
  );
}

// ---------- Kun ----------

function DayView({ date, items, isToday, nowMinutes }: { date: string; items: Occurrence[]; isToday: boolean; nowMinutes: number }) {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const free = useMemo(() => findFreeSlots(items, { nowMinutes: isToday ? nowMinutes : undefined }), [items, isToday, nowMinutes]);
  const freeTotal = free.reduce((s, f) => s + f.minutes, 0);

  return (
    <>
      {items.length === 0 ? (
        <EmptyState icon="calendar-clear-outline" title="Bu kunda reja yo‘q" text="Dars, vazifa yoki shaxsiy reja qo‘shing — yoki AI bilan kunni rejalashtiring" />
      ) : (
        items.map((o) => <OccurrenceRow key={o.key} item={o} />)
      )}

      <View style={styles.freeHeader}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Bo‘sh vaqtlar
        </Text>
        <Text style={styles.sectionMeta}>{freeTotal ? formatMinutes(freeTotal) : '—'}</Text>
      </View>
      {free.length === 0 ? (
        <Text style={styles.muted}>08:00–22:00 oralig‘ida 30 daqiqadan uzun bo‘sh vaqt yo‘q.</Text>
      ) : (
        free.map((f) => (
          <Pressable
            key={f.start}
            onPress={() => router.push({ pathname: '/rejalar/reja', params: { date, start: f.start, end: f.end } })}
            style={({ pressed }) => [styles.free, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
            accessibilityLabel={`Bo‘sh vaqt ${f.start} dan ${f.end} gacha, ${formatMinutes(f.minutes)}. Reja qo‘shish`}
          >
            <Ionicons name="time-outline" size={18} color={colors.green} />
            <Text style={styles.freeText}>
              {f.start}–{f.end}
            </Text>
            <Text style={styles.freeMeta}>{formatMinutes(f.minutes)}</Text>
            <Ionicons name="add-circle" size={22} color={colors.green} />
          </Pressable>
        ))
      )}
    </>
  );
}

// ---------- Hafta ----------

function WeekView({ week, data, today, onOpenDay }: { week: string[]; data: Parameters<typeof getOccurrences>[2]; today: string; onOpenDay: (iso: string) => void }) {
  const styles = useStyles();
  const items = useMemo(() => getOccurrences(week[0], week[6], data), [week, data]);
  return (
    <>
      {week.map((iso) => {
        const day = items.filter((o) => o.date === iso);
        const wd = fromISODate(iso).getDay();
        return (
          <View key={iso} style={styles.weekDay}>
            <Pressable onPress={() => onOpenDay(iso)} style={styles.weekHeader} accessibilityRole="button" accessibilityLabel={`${WEEK_DAYS.find((w) => w.day === wd)?.full}, ${formatShortDate(iso)}. Kunni ochish`}>
              <Text style={[styles.weekName, iso === today && styles.todayColor]}>
                {WEEK_DAYS.find((w) => w.day === wd)?.full}
              </Text>
              <Text style={styles.sectionMeta}>
                {formatShortDate(iso)} · {day.length ? `${day.length} ta` : 'bo‘sh'}
              </Text>
            </Pressable>
            {day.map((o) => (
              <OccurrenceRow key={o.key} item={o} compact />
            ))}
          </View>
        );
      })}
    </>
  );
}

// ---------- Oy ----------

function MonthView({ date, data, today, onSelect }: { date: string; data: Parameters<typeof getOccurrences>[2]; today: string; onSelect: (iso: string) => void }) {
  const styles = useStyles();
  const colors = useColors();
  const d = fromISODate(date);
  // (React Compiler bu hisoblarni o'zi memoizatsiya qiladi)
  const weeks = monthMatrix(d.getFullYear(), d.getMonth());
  const all = getOccurrences(weeks[0][0], weeks[weeks.length - 1][6], data);
  const selected = all.filter((o) => o.date === date);

  return (
    <>
      <View style={styles.monthCard}>
        <View style={styles.monthRow}>
          {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
            <Text key={wd} style={styles.monthHead}>
              {SHORT[wd]}
            </Text>
          ))}
        </View>
        {weeks.map((w) => (
          <View key={w[0]} style={styles.monthRow}>
            {w.map((iso) => {
              const inMonth = fromISODate(iso).getMonth() === d.getMonth();
              const types = [...new Set(all.filter((o) => o.date === iso).map((o) => o.type))];
              const isSel = iso === date;
              return (
                <Pressable
                  key={iso}
                  onPress={() => onSelect(iso)}
                  style={[styles.cell, isSel && { backgroundColor: colors.blue }]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSel }}
                  accessibilityLabel={`${formatShortDate(iso)}${types.length ? `, ${types.map((t) => TYPE_STYLE[t].label).join(', ')}` : ''}`}
                >
                  <Text
                    style={[
                      styles.cellText,
                      !inMonth && { color: colors.textMuted, opacity: 0.5 },
                      iso === today && !isSel && styles.todayColor,
                      isSel && { color: colors.onAccent },
                    ]}
                  >
                    {fromISODate(iso).getDate()}
                  </Text>
                  <View style={styles.dots}>
                    {types.slice(0, 4).map((t) => (
                      <View key={t} style={[styles.dot, { backgroundColor: isSel ? colors.onAccent : colors[TYPE_STYLE[t].tone] }]} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <Text style={[styles.sectionTitle, { marginTop: spacing.md, marginBottom: spacing.sm }]} accessibilityRole="header">
        {formatUzbekDate(d)}
      </Text>
      {selected.length === 0 ? <Text style={styles.muted}>Bu kunda reja yo‘q.</Text> : selected.map((o) => <OccurrenceRow key={o.key} item={o} />)}
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  content: { padding: spacing.md },
  nav: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.md },
  navBtn: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  navTitle: { ...typography.headline, color: colors.text, flex: 1, textAlign: 'center' },
  todayBtn: { backgroundColor: colors.blue + '1F', borderRadius: radius.full, paddingHorizontal: 12, minHeight: 32, justifyContent: 'center' },
  todayText: { ...typography.footnote, fontWeight: '700', color: colors.blue },
  tools: { gap: spacing.sm, paddingVertical: spacing.sm },
  tool: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    minHeight: 38,
  },
  toolText: { ...typography.footnote, fontWeight: '600', color: colors.text },
  exams: { gap: spacing.sm, paddingBottom: spacing.md },
  exam: { width: 128, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.sm + 2 },
  examDays: { ...typography.title2 },
  examUnit: { ...typography.caption, color: colors.textMuted },
  examTitle: { ...typography.footnote, fontWeight: '600', color: colors.text, marginTop: 4 },
  freeHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: { ...typography.headline, color: colors.text },
  sectionMeta: { ...typography.footnote, color: colors.textMuted },
  muted: { ...typography.footnote, color: colors.textMuted },
  free: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.green + '88',
    backgroundColor: colors.green + '10',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: MIN_TOUCH + 4,
    marginBottom: spacing.sm,
  },
  freeText: { ...typography.callout, fontWeight: '600', color: colors.text },
  freeMeta: { ...typography.footnote, color: colors.textMuted, flex: 1 },
  weekDay: { marginBottom: spacing.md },
  weekHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', minHeight: 32, marginBottom: 4 },
  weekName: { ...typography.headline, color: colors.text },
  todayColor: { color: colors.blue },
  monthCard: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.sm },
  monthRow: { flexDirection: 'row' },
  monthHead: { flex: 1, textAlign: 'center', ...typography.caption, color: colors.textMuted, paddingVertical: 6 },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: MIN_TOUCH, borderRadius: radius.sm, marginVertical: 1 },
  cellText: { ...typography.subhead, fontWeight: '600', color: colors.text },
  dots: { flexDirection: 'row', gap: 2, height: 6, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: radius.full },
}));
