// YO'L XARITASI — haftalar, kunlik vazifalar (belgilash), progress, ortda qolsa qayta moslash,
// keyingi 7 kunni Smart Planner kalendariga qo'shish, nazorat testini AI Test orqali yaratish.

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { Card, Notice, ProgressBar, SectionTitle, Stat, useBlockStyles } from '@/components/ui/Blocks';
import { placeInCalendar, pathProgress, rebalance } from '@/features/learningPath/plan';
import { useLearningPathStore } from '@/features/learningPath/store';
import { TASK_KINDS, type PathTask } from '@/features/learningPath/types';
import { freeSlotsFor } from '@/features/planner/freeTime';
import { usePlannerStore } from '@/features/planner/store';
import { confirmAction } from '@/lib/confirm';
import { formatShortDate, todayISO } from '@/lib/dates';
import { showInfo } from '@/lib/dialog';
import { haptics } from '@/lib/haptics';
import { MIN_TOUCH, makeStyles, radius, spacing, touchSlop, typography, useColors } from '@/theme';

export default function PathScreen() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const path = useLearningPathStore((x) => x.paths.find((p) => p.id === id));
  const today = todayISO();
  const [openWeek, setOpenWeek] = useState<number | null>(null);

  const pr = useMemo(() => (path ? pathProgress(path, today) : null), [path, today]);
  const currentWeek = useMemo(() => {
    if (!path) return 1;
    const t = path.tasks.find((x) => !x.done && x.date >= today) ?? path.tasks.find((x) => !x.done);
    return t?.week ?? path.weeks.length;
  }, [path, today]);

  if (!path || !pr) {
    return (
      <View style={s.container}>
        <Stack.Screen options={{ title: 'Topilmadi' }} />
        <Text style={[s.muted, { padding: spacing.md }]}>Bu yo‘l xaritasi topilmadi yoki o‘chirilgan.</Text>
      </View>
    );
  }

  const week = openWeek ?? currentWeek;
  const todays = path.tasks.filter((t) => t.date === today);

  const doRebalance = async () => {
    const r = rebalance(path, today);
    const ok = await confirmAction({
      title: 'Rejani qayta moslash',
      message: `${pr.behind} ta bajarilmagan vazifa bugundan boshlab muddatgacha qayta taqsimlanadi.${r.overflow > 0 ? `\n\nDiqqat: vaqt yetmaydi — ba’zi kunlarga 2 ta vazifa tushadi. Muddatni uzaytirishni ham o‘ylab ko‘ring.` : ''}`,
      confirmText: 'Moslash',
    });
    if (!ok) return;
    useLearningPathStore.getState().setTasks(path.id, r.tasks);
    haptics.success();
  };

  const toCalendar = async () => {
    const placed = placeInCalendar(path.tasks, today, 7, (d) => freeSlotsFor(d).free);
    if (placed.length === 0) return showInfo('Joy topilmadi', 'Keyingi 7 kunda bo‘sh vaqt yoki bajarilmagan vazifa yo‘q.');
    const existing = new Set(usePlannerStore.getState().events.filter((e) => path.planEventIds.includes(e.id)).map((e) => `${e.date}|${e.title}`));
    const fresh = placed.filter((p) => !existing.has(`${p.date}|${path.topic}: ${p.task.title}`));
    if (fresh.length === 0) return showInfo('Allaqachon qo‘shilgan', 'Bu vazifalar kalendarda bor.');
    const ok = await confirmAction({
      title: 'Kalendarga qo‘shish',
      message: `${fresh.length} ta vazifa keyingi 7 kundagi bo‘sh vaqtlarga qo‘yiladi:\n\n${fresh
        .slice(0, 6)
        .map((p) => `• ${formatShortDate(p.date)} ${p.start} — ${p.task.title}`)
        .join('\n')}${fresh.length > 6 ? `\n… va yana ${fresh.length - 6} ta` : ''}`,
      confirmText: 'Qo‘shish',
    });
    if (!ok) return;
    const ids = usePlannerStore.getState().addEvents(fresh.map((p) => ({ title: `${path.topic}: ${p.task.title}`, date: p.date, start: p.start, end: p.end, note: 'Yo‘l xaritasi', repeat: 'none', reminder: 10, source: 'user' })));
    useLearningPathStore.getState().addPlanEvents(path.id, ids);
    haptics.success();
    showInfo('Qo‘shildi', `${ids.length} ta vazifa kalendarga qo‘shildi.`);
  };

  const remove = async () => {
    const ok = await confirmAction({ title: 'Yo‘l xaritasini o‘chirish', message: `«${path.topic}» va uning vazifalari o‘chiriladi. Kalendarga qo‘shilgan rejalar qoladi.`, confirmText: 'O‘chirish', destructive: true });
    if (ok) {
      router.back();
      useLearningPathStore.getState().deletePath(path.id);
    }
  };

  const weekTasks = path.tasks.filter((t) => t.week === week);
  const w = path.weeks.find((x) => x.index === week);

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Stack.Screen options={{ title: path.topic }} />
      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat value={`${pr.percent}%`} label="bajarildi" tone="green" />
          <Stat value={`${pr.expected}%`} label="rejaga ko‘ra" tone="blue" />
          <Stat value={formatShortDate(path.deadline)} label="muddat" tone="violet" />
        </View>
        <ProgressBar percent={pr.percent} tone={pr.status === 'ortda' ? 'amber' : 'green'} />
        {path.goal ? <Text style={s.muted}>Maqsad: {path.goal}</Text> : null}
      </Card>

      {pr.status === 'ortda' ? (
        <Notice icon="alert-circle-outline" tone="amber">
          {pr.behind} ta vazifa o‘z vaqtida bajarilmagan. Rejani bugundan boshlab qayta taqsimlash mumkin.
        </Notice>
      ) : null}
      {pr.status === 'ortda' ? <Button title="Rejani qayta moslash" icon="refresh-outline" onPress={doRebalance} /> : null}

      <SectionTitle>Bugun</SectionTitle>
      <Card>{todays.length ? todays.map((t) => <TaskRow key={t.id} pathId={path.id} task={t} topic={path.topic} />) : <Text style={s.muted}>Bugunga vazifa yo‘q (dam olish kuni yoki tugagan)</Text>}</Card>

      <SectionTitle>Haftalar</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.weeks}>
        {path.weeks.map((x) => {
          const all = path.tasks.filter((t) => t.week === x.index);
          const done = all.length && all.every((t) => t.done);
          const on = x.index === week;
          return (
            <Pressable hitSlop={touchSlop(36)} key={x.index} onPress={() => setOpenWeek(x.index)} style={[styles.week, on && { backgroundColor: colors.blue, borderColor: colors.blue }]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${x.index}-hafta: ${x.title}`}>
              <Text style={[styles.weekText, on && { color: colors.onAccent }]}>
                {done ? '✓ ' : ''}
                {x.index}-hafta
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {w ? (
        <Card>
          <Text style={s.title}>{w.title}</Text>
          {w.goal ? <Text style={s.muted}>{w.goal}</Text> : null}
          {weekTasks.map((t) => (
            <TaskRow key={t.id} pathId={path.id} task={t} topic={path.topic} showDate />
          ))}
        </Card>
      ) : null}

      <Button title="Keyingi 7 kunni kalendarga qo‘shish" variant="secondary" icon="calendar-outline" onPress={toCalendar} />
      <Button title="O‘chirish" variant="danger" icon="trash-outline" onPress={remove} />
    </ScrollView>
  );
}

function TaskRow({ pathId, task, topic, showDate }: { pathId: string; task: PathTask; topic: string; showDate?: boolean }) {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const meta = TASK_KINDS[task.kind];
  const late = !task.done && task.date < todayISO();
  return (
    <View style={s.row}>
      <Pressable
        onPress={() => {
          haptics.tap();
          useLearningPathStore.getState().toggleTask(pathId, task.id);
        }}
        style={styles.check}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.done }}
        accessibilityLabel={`${meta.label}: ${task.title}`}
      >
        <Ionicons name={task.done ? 'checkmark-circle' : meta.icon} size={24} color={task.done ? colors.green : colors[meta.tone]} />
      </Pressable>
      <View style={s.flex}>
        <Text style={[s.text, task.done && styles.done]}>{task.title}</Text>
        <Text style={[s.muted, late && { color: colors.amber }]}>
          {meta.label} · {task.minutes} daq{showDate ? ` · ${formatShortDate(task.date)}` : ''}
          {late ? ' · kechikkan' : ''}
        </Text>
      </View>
      {task.kind === 'test' && !task.done ? (
        <Pressable hitSlop={touchSlop(34)} onPress={() => router.push({ pathname: '/oquv-markazi/test-yaratish', params: { subject: topic } })} style={styles.testBtn} accessibilityRole="button" accessibilityLabel={`${task.title}: AI test yaratish`}>
          <Text style={styles.testText}>Test</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  weeks: { gap: spacing.sm },
  week: { paddingHorizontal: 14, minHeight: 36, justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  weekText: { ...typography.subhead, fontWeight: '600', color: colors.text },
  check: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', marginLeft: -spacing.sm },
  done: { color: colors.textMuted, textDecorationLine: 'line-through' },
  testBtn: { paddingHorizontal: spacing.md, minHeight: 34, justifyContent: 'center', borderRadius: radius.full, backgroundColor: colors.amber + '26' },
  testText: { ...typography.subhead, fontWeight: '700', color: colors.amber },
}));
