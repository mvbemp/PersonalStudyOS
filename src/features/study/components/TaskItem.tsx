// Bitta vazifa qatori: chapda belgilash doirachasi, o'rtada nom va ma'lumot.
// Doirachani bosish — bajarildi/bajarilmadi, qatorni bosish — tahrirlash.

import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { listExit, listLayout, SPRING } from '@/components/ui/motion';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { makeStyles, radius, spacing, textSize, useColors, type Tone } from '@/theme';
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

// Belgilangan qator ro'yxatdan chiqishidan oldin shuncha ko'rinib turadi
const CHECK_HOLD_MS = 350;

export function TaskItem({ task, onToggle, onPress, compact }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const overdue = !task.done && task.dueDate !== null && daysBetween(todayISO(), task.dueDate) < 0;
  const meta = [task.subject, task.dueDate ? formatRelativeDate(task.dueDate) : null]
    .filter(Boolean)
    .join(' · ');

  // Bajarildi deb belgilash: avval doiracha to'ladi va bir "sakraydi", so'ng qator ro'yxatdan chiqadi.
  // Aks holda vazifa bir zumda yo'qolib, foydalanuvchi belgilanganini ko'rmay qolardi.
  const pop = useSharedValue(1);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  const [checking, setChecking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const shownDone = task.done || checking;
  const toggle = () => {
    if (checking) return;
    if (task.done) return onToggle();
    setChecking(true);
    haptics.success();
    pop.set(withSequence(withTiming(1.2, { duration: 110 }), withSpring(1, SPRING)));
    timer.current = setTimeout(() => {
      timer.current = null;
      setChecking(false);
      onToggle();
    }, CHECK_HOLD_MS);
  };

  return (
    // Ro'yxatdan chiqsa (bajarildi, o'chirildi) — silliq yo'qoladi, qolganlari joyiga suriladi
    <Animated.View exiting={listExit} layout={listLayout}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.row, !compact && styles.card, pressed && { opacity: 0.75 }]}
        accessibilityRole="button"
        accessibilityLabel={`${task.title}. Tahrirlash`}
      >
        <Pressable
          onPress={toggle}
          hitSlop={10}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: shownDone }}
          accessibilityLabel={shownDone ? 'Bajarilmagan deb belgilash' : 'Bajarildi deb belgilash'}
        >
          <Animated.View style={[styles.check, shownDone && styles.checkDone, popStyle]}>
            {shownDone && <Ionicons name="checkmark" size={16} color={colors.onAccent} />}
          </Animated.View>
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
    </Animated.View>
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
    borderRadius: radius.full,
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
    fontSize: textSize.callout,
    fontWeight: '600',
  },
  titleDone: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  meta: {
    color: colors.textMuted,
    fontSize: textSize.footnote,
    marginTop: 2,
  },
  priority: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },
}));
