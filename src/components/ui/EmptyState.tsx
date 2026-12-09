// BO'SH HOLAT — ro'yxatda hali hech narsa bo'lmaganda.
// Ikonka (rangli doira ichida), sarlavha, izoh va ixtiyoriy harakat tugmasi.

import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/modules';
import { haptics } from '@/lib/haptics';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors, type Tone } from '@/theme';

type Props = {
  icon: IconName;
  title: string;
  text?: string;
  tone?: Tone;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ icon, title, text, tone = 'blue', actionLabel, onAction }: Props) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.box} accessible={!onAction} accessibilityLabel={!onAction ? `${title}. ${text ?? ''}` : undefined}>
      <View style={[styles.iconWrap, { backgroundColor: colors[tone] + '1F' }]}>
        <Ionicons name={icon} size={30} color={colors[tone]} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {text ? <Text style={styles.text}>{text}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={() => {
            haptics.tap();
            onAction();
          }}
          style={({ pressed }) => [styles.action, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          <Ionicons name="add" size={18} color={colors.onAccent} />
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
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
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: { ...typography.headline, color: colors.text, textAlign: 'center' },
  text: { ...typography.footnote, color: colors.textMuted, textAlign: 'center', lineHeight: 19, maxWidth: 300 },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
    backgroundColor: colors.blue,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md + 4,
    minHeight: MIN_TOUCH,
  },
  actionText: { ...typography.callout, fontWeight: '700', color: colors.onAccent },
}));
