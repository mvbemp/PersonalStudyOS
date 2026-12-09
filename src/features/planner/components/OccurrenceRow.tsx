// Kalendardagi bitta element: dars, vazifa, imtihon yoki shaxsiy reja.
// Bosilganda — tegishli tahrirlash formasi ochiladi.

import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/modules';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors, type Tone } from '@/theme';
import type { Occurrence, OccurrenceType } from '../types';

export const TYPE_STYLE: Record<OccurrenceType, { label: string; tone: Tone; icon: IconName }> = {
  dars: { label: 'Dars', tone: 'cyan', icon: 'school-outline' },
  vazifa: { label: 'Vazifa', tone: 'blue', icon: 'checkbox-outline' },
  imtihon: { label: 'Imtihon', tone: 'violet', icon: 'ribbon-outline' },
  reja: { label: 'Reja', tone: 'green', icon: 'flag-outline' },
};

export function hrefForOccurrence(o: Occurrence): Href {
  switch (o.type) {
    case 'dars':
      return { pathname: '/dars-jadvali/dars', params: { id: o.refId } };
    case 'vazifa':
    case 'imtihon':
      return { pathname: '/mening-oqishim/vazifa', params: { id: o.refId } };
    case 'reja':
      return { pathname: '/rejalar/reja', params: { id: o.refId } };
  }
}

export function OccurrenceRow({ item, compact }: { item: Occurrence; compact?: boolean }) {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const st = TYPE_STYLE[item.type];
  const time = item.start ? `${item.start}–${item.end}` : 'Kun bo‘yi';

  return (
    <Pressable
      onPress={() => router.push(hrefForOccurrence(item))}
      style={({ pressed }) => [styles.row, compact && styles.compact, pressed && { opacity: 0.75 }]}
      accessibilityRole="button"
      accessibilityLabel={`${st.label}: ${item.title}. ${time}${item.done ? '. Bajarilgan' : ''}. Tahrirlash`}
    >
      <View style={styles.time}>
        <Text style={styles.timeStart}>{item.start ?? 'Kun'}</Text>
        <Text style={styles.timeEnd}>{item.end ?? 'bo‘yi'}</Text>
      </View>
      <View style={[styles.bar, { backgroundColor: colors[st.tone] }]} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, item.done && styles.done]} numberOfLines={1}>
          {item.title}
        </Text>
        <View style={styles.metaRow}>
          <Ionicons name={st.icon} size={13} color={colors[st.tone]} />
          <Text style={[styles.meta, { color: colors[st.tone] }]}>{st.label}</Text>
          {item.subtitle ? (
            <Text style={styles.meta} numberOfLines={1}>
              · {item.subtitle}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
    minHeight: MIN_TOUCH + 12,
  },
  compact: { paddingVertical: 10 },
  time: { width: 46 },
  timeStart: { ...typography.subhead, fontWeight: '700', color: colors.text },
  timeEnd: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  bar: { width: 3, alignSelf: 'stretch', borderRadius: radius.full },
  title: { ...typography.callout, fontWeight: '600', color: colors.text },
  done: { color: colors.textMuted, textDecorationLine: 'line-through' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  meta: { ...typography.caption, color: colors.textMuted, flexShrink: 1 },
}));
