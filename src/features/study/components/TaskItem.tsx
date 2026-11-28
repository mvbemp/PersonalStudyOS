// Bitta vazifa qatori: chapda belgilash doirachasi, o'rtada nom va ma'lumot.
// Doirachani bosish — bajarildi/bajarilmadi, qatorni bosish — tahrirlash.

import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import { makeStyles, radius, spacing, useColors, type Tone } from '@/theme';
import { daysBetween, formatRelativeDate, todayISO } from '@/lib/dates';
import type { Priority, Task } from '../types';

const priorityTone: Record<Priority, Tone> = {
  yuqori: 'red',
  orta: 'amber',
  past: 'textMuted',
};

type Props = {
  task: Task;
  onToggle: () => void;
  onPress: () => void;
  compact?: boolean; // Bosh sahifadagi ixcham ko'rinish (ramkasiz)
};

export function TaskItem({ task, onToggle, onPress, compact }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const overdue = !task.done && task.dueDate !== null && daysBetween(todayISO(), task.dueDate) < 0;
  const meta = [task.subject, task.dueDate ? formatRelativeDate(task.dueDate) : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, !compact && styles.card, pressed && { opacity: 0.75 }]}
      accessibilityRole="button"
      accessibilityLabel={`${task.title}. Tahrirlash`}
    >
      <Pressable
        onPress={onToggle}
        hitSlop={10}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.done }}
        accessibilityLabel={task.done ? 'Bajarilmagan deb belgilash' : 'Bajarildi deb belgilash'}
        style={[styles.check, task.done && styles.checkDone]}
      >
        {task.done && <Ionicons name="checkmark" size={16} color={colors.onAccent} />}
      </Pressable>

      <View style={styles.info}>
        <Text style={[styles.title, task.done && styles.titleDone]} numberOfLines={2}>
          {task.title}
        </Text>
        {meta ? (
          <Text style={[styles.meta, overdue && { color: colors.red }]} numberOfLines={1}>
            {overdue ? `Muddati o‘tgan · ${meta}` : meta}
          </Text>
        ) : null}
      </View>

      {!task.done && <View style={[styles.priority, { backgroundColor: colors[priorityTone[task.priority]] }]} />}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  info: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  titleDone: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  meta: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  priority: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
}));
