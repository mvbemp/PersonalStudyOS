// AI AMALLARI TARIXI — AI ilovada nima qilgani yoki qilmoqchi bo'lgani.

import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { EmptyState } from '@/components/ui/EmptyState';
import type { IconName } from '@/constants/modules';
import { makeStyles, radius, spacing, textSize, useColors, type Tone } from '@/theme';
import { useActionLogStore, type ActionStatus } from '@/features/ai/actionLog';
import { confirmAction } from '@/lib/confirm';
import { formatRelativeDate, toISODate } from '@/lib/dates';

const STATUS_STYLE: Record<ActionStatus, { icon: IconName; tone: Tone; label: string }> = {
  bajarildi: { icon: 'checkmark-circle', tone: 'green', label: 'Bajarildi' },
  'rad etildi': { icon: 'hand-left', tone: 'amber', label: 'Siz rad etdingiz' },
  takror: { icon: 'copy', tone: 'cyan', label: 'Takror — bloklandi' },
  xato: { icon: 'alert-circle', tone: 'red', label: 'Bajarilmadi' },
  'bekor qilindi': { icon: 'arrow-undo-circle', tone: 'textMuted', label: 'Bekor qilindi' },
};

export default function AiHistoryScreen() {
  const styles = useStyles();
  const colors = useColors();
  const entries = useActionLogStore((s) => s.entries);
  const clear = useActionLogStore((s) => s.clear);

  const handleClear = async () => {
    const ok = await confirmAction({
      title: 'Tarixni tozalash',
      message: 'AI amallari tarixi o‘chiriladi. Ma’lumotlaringiz (darslar, vazifalar…) o‘zgarmaydi.',
      confirmText: 'Tozalash',
    });
    if (ok) clear();
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () =>
            entries.length > 0 ? (
              <Pressable onPress={handleClear} hitSlop={10} accessibilityRole="button" accessibilityLabel="Tarixni tozalash">
                <Ionicons name="trash-outline" size={21} color={colors.text} />
              </Pressable>
            ) : null,
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {entries.length === 0 ? (
          <EmptyState
            icon="time-outline"
            title="Hali amal bajarilmagan"
            text="AI dars, vazifa, xarajat yoki konspekt qo‘shsa yoki o‘chirsa, shu yerda ko‘rinadi"
          />
        ) : (
          entries.map((e) => {
            const st = STATUS_STYLE[e.status];
            const time = new Date(e.at);
            return (
              <View key={e.id} style={styles.row}>
                <Ionicons name={st.icon} size={20} color={colors[st.tone]} style={{ marginTop: 1 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.text}>{e.text}</Text>
                  <Text style={styles.meta}>
                    <Text style={{ color: colors[st.tone] }}>{st.label}</Text>
                    {` · ${formatRelativeDate(toISODate(time))}, ${time.toTimeString().slice(0, 5)}`}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  text: { color: colors.text, fontSize: textSize.subhead, lineHeight: 20 },
  meta: { color: colors.textMuted, fontSize: textSize.caption, marginTop: 4 },
}));
