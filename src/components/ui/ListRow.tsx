// RO'YXAT QATORI — Apple Settings uslubida: rangli ikonka, sarlavha, izoh va strelka.
// Profil, Qidiruv va Sozlamalarda ishlatiladi.

import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { IconName } from '@/constants/modules';
import { haptics } from '@/lib/haptics';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors, type Tone } from '@/theme';

type Props = {
  icon: IconName;
  tone?: Tone;
  title: string;
  subtitle?: string;
  value?: string; // o'ng tomondagi qiymat (masalan, "3 ta")
  onPress?: () => void;
  right?: ReactNode; // strelka o'rniga boshqa element (masalan, Switch)
  last?: boolean; // oxirgi qator — pastki chiziq chizilmaydi
};

export function ListRow({ icon, tone = 'blue', title, subtitle, value, onPress, right, last }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const content = (
    <>
      <View style={[styles.icon, { backgroundColor: colors[tone] + '1F' }]}>
        <Ionicons name={icon} size={19} color={colors[tone]} />
      </View>
      <View style={[styles.body, !last && styles.divider]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {value ? <Text style={styles.value}>{value}</Text> : null}
        {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.textMuted} /> : null)}
      </View>
    </>
  );

  if (!onPress) {
    return <View style={styles.row}>{content}</View>;
  }
  return (
    <Pressable
      onPress={() => {
        haptics.select();
        onPress();
      }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceLight }]}
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, value].filter(Boolean).join('. ')}
    >
      {content}
    </Pressable>
  );
}

// Qatorlarni o'rab turuvchi oq/qorong'i kartochka (sarlavhasi bilan)
export function ListSection({ title, children }: { title?: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      {title ? (
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      <View style={styles.card}>{children}</View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.md, minHeight: MIN_TOUCH + 8 },
  icon: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 12,
    paddingRight: spacing.md,
    marginLeft: spacing.md,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { ...typography.body, color: colors.text },
  subtitle: { ...typography.footnote, color: colors.textMuted, marginTop: 2 },
  value: { ...typography.subhead, color: colors.textMuted },
  section: { marginBottom: spacing.lg },
  sectionTitle: {
    ...typography.footnote,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: spacing.sm,
    marginLeft: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
}));
