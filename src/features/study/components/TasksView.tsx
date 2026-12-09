// MENING O'QISHIM — vazifalar ro'yxati.
// Tepada umumiy natija, so'ng "Faol" / "Bajarilgan" bo'limlari.

import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EmptyState } from '@/components/ui/EmptyState';
import { FLOATING_BUTTON_SPACE, FloatingButton } from '@/components/ui/Button';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';
import { TaskItem } from '@/features/study/components/TaskItem';
import { useStudyStore } from '@/features/study/store';
import { groupActiveTasks } from '@/features/study/utils';
import { saveAutoSnapshot } from '@/lib/backup';
import { confirmAction } from '@/lib/confirm';

type Tab = 'faol' | 'bajarilgan';

export function TasksView() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const tasks = useStudyStore((s) => s.tasks);
  const toggleTask = useStudyStore((s) => s.toggleTask);
  const clearCompleted = useStudyStore((s) => s.clearCompleted);
  const [tab, setTab] = useState<Tab>('faol');

  const active = useMemo(() => tasks.filter((t) => !t.done), [tasks]);
  const done = useMemo(
    () => tasks.filter((t) => t.done).sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
    [tasks],
  );
  const groups = useMemo(() => groupActiveTasks(active), [active]);
  const progress = tasks.length ? done.length / tasks.length : 0;

  const openTask = (id: string) => router.push({ pathname: '/mening-oqishim/vazifa', params: { id } });

  const handleClearCompleted = async () => {
    const ok = await confirmAction({
      title: 'Bajarilganlarni tozalash',
      message: `${done.length} ta bajarilgan vazifa o‘chiriladi.`,
      confirmText: 'Tozalash',
    });
    if (!ok) return;
    await saveAutoSnapshot('"Bajarilganlarni tozalash" dan oldin');
    clearCompleted();
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: FLOATING_BUTTON_SPACE }]}>
        {/* Umumiy natija */}
        <View style={styles.summary}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryTitle}>Umumiy natija</Text>
            <Text style={styles.summaryValue}>
              {done.length} / {tasks.length}
            </Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
          <Text style={styles.summaryHint}>
            {tasks.length === 0
              ? 'Birinchi vazifangizni qo‘shing'
              : active.length === 0
                ? 'Barcha vazifalar bajarildi. Barakalla! 🎉'
                : `${active.length} ta vazifa bajarilishi kerak`}
          </Text>
        </View>

        <View style={styles.tabs}>
          <SegmentedControl
            options={[
              { value: 'faol', label: `Faol (${active.length})` },
              { value: 'bajarilgan', label: `Bajarilgan (${done.length})` },
            ]}
            value={tab}
            onChange={setTab}
          />
        </View>

        {tab === 'faol' ? (
          groups.length === 0 ? (
            <EmptyState
              icon="checkmark-done-circle-outline"
              title="Faol vazifa yo‘q"
              text="Uy vazifasi, referat yoki imtihonga tayyorgarlikni qo‘shing"
            />
          ) : (
            groups.map((group) => (
              <View key={group.key} style={styles.group}>
                <Text style={[styles.groupTitle, group.danger && { color: colors.red }]}>
                  {group.title} · {group.tasks.length}
                </Text>
                {group.tasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={() => toggleTask(task.id)}
                    onPress={() => openTask(task.id)}
                  />
                ))}
              </View>
            ))
          )
        ) : done.length === 0 ? (
          <EmptyState icon="trophy-outline" title="Hali bajarilgan vazifa yo‘q" />
        ) : (
          <>
            {done.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={() => toggleTask(task.id)}
                onPress={() => openTask(task.id)}
              />
            ))}
            <Pressable onPress={handleClearCompleted} style={styles.clear} hitSlop={8}>
              <Text style={styles.clearText}>Bajarilganlarni tozalash</Text>
            </Pressable>
          </>
        )}
      </ScrollView>

      <FloatingButton
        title="Vazifa qo‘shish"
        onPress={() => router.push('/mening-oqishim/vazifa')}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
  },
  summary: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitle: {
    color: colors.text,
    fontSize: textSize.body,
    fontWeight: '700',
  },
  summaryValue: {
    color: colors.blue,
    fontSize: textSize.body,
    fontWeight: '800',
  },
  track: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    overflow: 'hidden',
    marginVertical: spacing.sm,
  },
  fill: {
    height: '100%',
    backgroundColor: colors.green,
  },
  summaryHint: {
    color: colors.textMuted,
    fontSize: textSize.footnote,
  },
  tabs: {
    marginBottom: spacing.md,
  },
  group: {
    marginBottom: spacing.sm,
  },
  groupTitle: {
    color: colors.textMuted,
    fontSize: textSize.footnote,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  clear: {
    alignSelf: 'center',
    marginTop: spacing.md,
  },
  clearText: {
    color: colors.red,
    fontSize: textSize.footnote,
    fontWeight: '600',
  },
}));
