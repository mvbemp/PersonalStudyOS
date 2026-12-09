// Dars jadvali ekranidagi bitta dars kartochkasi.
// Bosilganda — tahrirlash ekrani ochiladi.

import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';
import type { Lesson } from '../types';

type Props = {
  lesson: Lesson;
  onPress: () => void;
};

export function LessonCard({ lesson, onPress }: Props) {
  const styles = useStyles();
  const colors = useColors();
  // Xona va o'qituvchi ixtiyoriy — borini " · " bilan birlashtiramiz
  const meta = [lesson.room, lesson.teacher].filter(Boolean).join(' · ');

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.75 }]}
      accessibilityRole="button"
      accessibilityLabel={`${lesson.subject}, ${lesson.start}–${lesson.end}. Tahrirlash`}
    >
      <View style={styles.timeCol}>
        <Text style={styles.start}>{lesson.start}</Text>
        <Text style={styles.end}>{lesson.end}</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.info}>
        <Text style={styles.subject} numberOfLines={1}>
          {lesson.subject}
        </Text>
        {meta ? (
          <Text style={styles.meta} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
        <View style={styles.typeBadge}>
          <Text style={styles.typeText}>{lesson.type}</Text>
        </View>
      </View>

      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  timeCol: {
    width: 52,
  },
  start: {
    color: colors.text,
    fontSize: textSize.callout,
    fontWeight: '700',
  },
  end: {
    color: colors.textMuted,
    fontSize: textSize.footnote,
    marginTop: 2,
  },
  divider: {
    width: 3,
    alignSelf: 'stretch',
    borderRadius: radius.full,
    backgroundColor: colors.blue,
    marginHorizontal: spacing.md,
  },
  info: {
    flex: 1,
  },
  subject: {
    color: colors.text,
    fontSize: textSize.body,
    fontWeight: '700',
  },
  meta: {
    color: colors.textMuted,
    fontSize: textSize.footnote,
    marginTop: 2,
  },
  typeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.violet + '26',
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 6,
  },
  typeText: {
    color: colors.violet,
    fontSize: textSize.caption2,
    fontWeight: '700',
  },
}));
