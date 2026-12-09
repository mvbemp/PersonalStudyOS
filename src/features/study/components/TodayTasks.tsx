// BUGUNGI VAZIFALAR — Bosh sahifadagi blok.
// Bugun topshirilishi kerak va muddati o'tgan vazifalar ko'rinadi.
// Doirachani bosib, vazifani shu yerning o'zida bajarildi deb belgilash mumkin.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';
import { useStudyStore } from '../store';
import { getUrgentTasks } from '../utils';
import { TaskItem } from './TaskItem';

const MAX_VISIBLE = 4;

export function TodayTasks() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const tasks = useStudyStore((s) => s.tasks);
  const toggleTask = useStudyStore((s) => s.toggleTask);
  const urgent = useMemo(() => getUrgentTasks(tasks), [tasks]);

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.sectionTitle}>Bugungi vazifalar</Text>
          {urgent.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{urgent.length} ta</Text>
            </View>
          )}
        </View>
        <Pressable onPress={() => router.push({ pathname: '/reja', params: { view: 'vazifalar' } })} hitSlop={10} style={styles.seeAll}>
          <Text style={styles.seeAllText}>Hammasi</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.blue} />
        </Pressable>
      </View>

      <View style={styles.card}>
        {urgent.length === 0 ? (
          <Pressable onPress={() => router.push('/mening-oqishim/vazifa')} style={styles.empty}>
            <Ionicons name="checkmark-done-circle-outline" size={22} color={colors.green} />
            <Text style={styles.emptyText}>Bugunga vazifa yo‘q</Text>
            <Text style={styles.addText}>+ Qo‘shish</Text>
          </Pressable>
        ) : (
          <>
            {urgent.slice(0, MAX_VISIBLE).map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                compact
                onToggle={() => toggleTask(task.id)}
                onPress={() => router.push({ pathname: '/mening-oqishim/vazifa', params: { id: task.id } })}
              />
            ))}
            {urgent.length > MAX_VISIBLE && (
              <Text style={styles.more}>yana {urgent.length - MAX_VISIBLE} ta vazifa…</Text>
            )}
          </>
        )}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  section: { marginBottom: spacing.lg },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionTitle: { color: colors.text, fontSize: textSize.title3, fontWeight: '700' },
  badge: { backgroundColor: colors.surfaceLight, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { color: colors.textMuted, fontSize: textSize.caption, fontWeight: '600' },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAllText: { color: colors.blue, fontSize: textSize.subhead, fontWeight: '600' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  empty: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  emptyText: { flex: 1, color: colors.textMuted, fontSize: textSize.subhead },
  addText: { color: colors.blue, fontSize: textSize.subhead, fontWeight: '600' },
  more: { color: colors.textMuted, fontSize: textSize.footnote, paddingVertical: spacing.sm },
}));
