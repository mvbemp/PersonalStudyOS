// UMUMIY BLOKLAR — kartochka, ko'rsatkich, progress, bo'lim sarlavhasi (O'quv markazi va Moliya).

import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { IconName } from '@/constants/modules';
import { makeStyles, radius, spacing, typography, useColors, type Tone } from '@/theme';

export function Card({ children, style, onPress, label }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string }) {
  const styles = useStyles();
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, style, pressed && { opacity: 0.75 }]} accessibilityRole="button" accessibilityLabel={label}>
      {children}
    </Pressable>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.section} accessibilityRole="header">
        {children}
      </Text>
      {right}
    </View>
  );
}

export function Stat({ value, label, tone = 'blue' }: { value: string; label: string; tone?: Tone }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: colors[tone] }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.statLabel} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

export function ProgressBar({ percent, tone = 'blue' }: { percent: number; tone?: Tone }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.bar} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }}>
      <View style={[styles.barFill, { width: `${Math.max(0, Math.min(100, percent))}%`, backgroundColor: colors[tone] }]} />
    </View>
  );
}

export function IconBadge({ icon, tone }: { icon: IconName; tone: Tone }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={[styles.badge, { backgroundColor: colors[tone] + '1F' }]}>
      <Ionicons name={icon} size={20} color={colors[tone]} />
    </View>
  );
}

export function Notice({ icon = 'information-circle-outline', tone = 'amber', children }: { icon?: IconName; tone?: Tone; children: ReactNode }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={[styles.notice, { backgroundColor: colors[tone] + '17' }]}>
      <Ionicons name={icon} size={18} color={colors[tone]} />
      <Text style={styles.noticeText}>{children}</Text>
    </View>
  );
}

// Foiz → rang: yaxshi yashil, o'rtacha sariq, past qizil
export const toneForPercent = (p: number | null): Tone => (p === null ? 'textMuted' : p >= 75 ? 'green' : p >= 55 ? 'amber' : 'red');

export const useStudyStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center', padding: spacing.md, paddingBottom: spacing.xl * 2, gap: spacing.md },
  title: { ...typography.headline, color: colors.text },
  text: { ...typography.callout, color: colors.text, lineHeight: 22 },
  muted: { ...typography.footnote, color: colors.textMuted, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  flex: { flex: 1 },
  error: { ...typography.footnote, color: colors.red },
}));

const useStyles = makeStyles((colors) => ({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: spacing.sm },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  section: { ...typography.caption, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  stat: { flex: 1, minWidth: 0, alignItems: 'center', paddingVertical: spacing.sm },
  statValue: { ...typography.title2 },
  statLabel: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginTop: 2 },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceLight, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  badge: { width: 40, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  notice: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
  noticeText: { ...typography.footnote, flex: 1, color: colors.text, lineHeight: 19 },
}));

// Qisqa nom (moliya va boshqa bo'limlar uchun)
export const useBlockStyles = useStudyStyles;
