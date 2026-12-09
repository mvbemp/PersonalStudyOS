// ESLATMALAR SOZLAMALARI
// Ruxsat faqat foydalanuvchi o'zi yoqqanda so'raladi. O'chirilsa — barcha reja eslatmalari bekor qilinadi.

import { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, Switch, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { Button } from '@/components/ui/Button';
import { ListRow, ListSection } from '@/components/ui/ListRow';
import { runNotificationSync } from '@/features/planner/NotificationSync';
import { countPlanNotifications, notificationsSupported, requestPermission, sendTestNotification } from '@/features/planner/notifications';
import { useSettingsStore } from '@/features/settings/store';
import { showError, showInfo } from '@/lib/dialog';
import { haptics } from '@/lib/haptics';
import { makeStyles, radius, readableWidth, spacing, typography, useColors } from '@/theme';

const LESSON_OPTIONS = [
  { value: '0', label: 'Yo‘q' },
  { value: '5', label: '5 daq' },
  { value: '15', label: '15 daq' },
  { value: '30', label: '30 daq' },
  { value: '60', label: '1 soat' },
];
const TIME_OPTIONS = ['07:00', '08:00', '09:00', '12:00', '19:00'].map((t) => ({ value: t, label: t }));

export default function NotificationSettingsScreen() {
  const styles = useStyles();
  const colors = useColors();
  const r = useSettingsStore((s) => s.reminders);
  const setReminders = useSettingsStore((s) => s.setReminders);
  const [count, setCount] = useState<number | null>(null);

  const refreshCount = useCallback(() => {
    // sinxron 1.5 s kechikish bilan ishlaydi — biroz kutib sanaymiz
    setTimeout(() => countPlanNotifications().then(setCount).catch(() => setCount(null)), 2000);
  }, []);
  useEffect(refreshCount, [r, refreshCount]);

  const toggle = async (next: boolean) => {
    if (next) {
      const ok = await requestPermission();
      if (!ok) {
        showError('Bildirishnomalarga ruxsat berilmagan. Telefon sozlamalarida ruxsat bering.', 'Ruxsat yo‘q');
        Linking.openSettings().catch(() => undefined);
        return;
      }
      haptics.success();
    }
    setReminders({ enabled: next });
    await runNotificationSync().catch(() => undefined);
    refreshCount();
  };

  if (!notificationsSupported) {
    return (
      <View style={[styles.container, { padding: spacing.md }]}>
        <Text style={styles.text}>Eslatmalar faqat telefondagi ilovada ishlaydi.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ListSection>
        <ListRow
          icon="notifications-outline"
          tone="amber"
          title="Eslatmalar"
          subtitle={r.enabled ? (count === null ? 'Yoqilgan' : `Yoqilgan · ${count} ta rejalashtirilgan`) : 'O‘chiq'}
          right={<Switch value={r.enabled} onValueChange={toggle} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="Eslatmalar" />}
          last
        />
      </ListSection>

      <View style={[styles.card, !r.enabled && styles.disabled]} pointerEvents={r.enabled ? 'auto' : 'none'}>
        <Text style={styles.label}>Darsdan oldin</Text>
        <ChipSelect options={LESSON_OPTIONS} value={String(r.lessonMinutes)} onChange={(v) => setReminders({ lessonMinutes: Number(v) })} />

        <View style={styles.switchRow}>
          <Text style={styles.text}>Vazifa muddati (bir kun oldin va o‘sha kuni)</Text>
          <Switch value={r.tasks} onValueChange={(v) => setReminders({ tasks: v })} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="Vazifa eslatmalari" />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.text}>Imtihonlar (3 kun va 1 kun oldin)</Text>
          <Switch value={r.exams} onValueChange={(v) => setReminders({ exams: v })} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="Imtihon eslatmalari" />
        </View>

        <Text style={[styles.label, { marginTop: spacing.md }]}>Vazifa va imtihon eslatmalari vaqti</Text>
        <ChipSelect options={TIME_OPTIONS} value={r.time} onChange={(v) => setReminders({ time: v })} />
        <Text style={styles.hint}>Shaxsiy rejalar uchun eslatma har bir rejaning o‘zida tanlanadi.</Text>
      </View>

      <Button
        title="Sinov eslatmasi (10 soniyadan keyin)"
        icon="paper-plane-outline"
        variant="secondary"
        onPress={async () => {
          if (!(await requestPermission())) {
            showError('Avval bildirishnomalarga ruxsat bering.');
            return;
          }
          await sendTestNotification();
          showInfo('Yuborildi', 'Ilovani yopib yoki fonga o‘tkazib kuting — 10 soniyadan keyin eslatma keladi.');
        }}
      />

      <View style={styles.info}>
        <Text style={styles.infoTitle}>Bilib qo‘ying</Text>
        <Text style={styles.text}>
          • Eslatmalar telefonning o‘zida rejalashtiriladi — internet kerak emas.{'\n'}
          • Dars, vazifa yoki reja tahrirlansa yoki o‘chirilsa, eslatmasi avtomatik yangilanadi.{'\n'}
          • iPhone bir vaqtda ko‘pi bilan 64 ta eslatma saqlaydi, shuning uchun eng yaqin 60 tasi rejalashtiriladi; qolganlari ilova keyingi ochilganda qo‘shiladi.{'\n'}
          • Expo Go’da mahalliy eslatmalar ishlaydi; App Store / Play Market versiyasi uchun development build kerak bo‘ladi.
        </Text>
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { ...readableWidth, padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  disabled: { opacity: 0.45 },
  label: { ...typography.footnote, fontWeight: '600', color: colors.textMuted, marginBottom: spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md, minHeight: 44 },
  text: { ...typography.subhead, color: colors.text, flex: 1, lineHeight: 21 },
  hint: { ...typography.caption, color: colors.textMuted, marginTop: spacing.sm },
  info: { backgroundColor: colors.surfaceLight, borderRadius: radius.lg, padding: spacing.md },
  infoTitle: { ...typography.headline, color: colors.text, marginBottom: spacing.sm },
}));
