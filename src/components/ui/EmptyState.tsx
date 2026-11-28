// Ro'yxat bo'sh bo'lganda ko'rsatiladigan blok.

import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import type { IconName } from '@/constants/modules';
import { makeStyles, radius, spacing, useColors } from '@/theme';

type Props = {
  icon: IconName;
  title: string;
  text?: string;
};

export function EmptyState({ icon, title, text }: Props) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.box}>
      <Ionicons name={icon} size={36} color={colors.textMuted} />
      <Text style={styles.title}>{title}</Text>
      {text ? <Text style={styles.text}>{text}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  box: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  text: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
}));
