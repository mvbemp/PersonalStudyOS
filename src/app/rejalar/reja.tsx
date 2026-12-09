// SHAXSIY REJA QO'SHISH / TAHRIRLASH
//   /rejalar/reja?date=2026-11-30&start=14:00&end=16:00 → yangi (bo'sh vaqtdan ochilganda vaqt to'ldiriladi)
//   /rejalar/reja?id=abc                                 → tahrirlash / o'chirish
// Saqlangach yoki o'chirilgach eslatmalar avtomatik yangilanadi (NotificationSync).

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { DateField } from '@/components/form/DateField';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { TimeField } from '@/components/form/TimeField';
import { Button } from '@/components/ui/Button';
import { FormFooter } from '@/components/ui/FormFooter';
import { usePlanEvent, usePlannerStore } from '@/features/planner/store';
import { REMINDER_OPTIONS, REPEATS, type PlanEventInput } from '@/features/planner/types';
import { isValidTime, toMinutes } from '@/features/schedule/utils';
import { useSettingsStore } from '@/features/settings/store';
import { confirmAction } from '@/lib/confirm';
import { addDaysISO, todayISO } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { makeStyles, radius, spacing, textSize, typography, useColors } from '@/theme';
import { closeScreen } from '@/lib/navigation';

export default function PlanEventScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; date?: string; start?: string; end?: string }>();
  const existing = usePlanEvent(params.id);
  const addEvent = usePlannerStore((s) => s.addEvent);
  const updateEvent = usePlannerStore((s) => s.updateEvent);
  const deleteEvent = usePlannerStore((s) => s.deleteEvent);
  const remindersOn = useSettingsStore((s) => s.reminders.enabled);

  const [form, setForm] = useState<PlanEventInput>(() => ({
    title: existing?.title ?? '',
    date: existing?.date ?? params.date ?? todayISO(),
    start: existing?.start ?? params.start ?? '',
    end: existing?.end ?? params.end ?? '',
    note: existing?.note ?? '',
    repeat: existing?.repeat ?? 'none',
    reminder: existing ? existing.reminder : 15,
  }));
  const [error, setError] = useState<string | null>(null);
  const update = <K extends keyof PlanEventInput>(k: K, v: PlanEventInput[K]) => {
    setForm((p) => ({ ...p, [k]: v }));
    setError(null);
  };

  const handleSave = () => {
    const input = { ...form, title: form.title.trim(), note: form.note.trim() };
    const problem = !input.title
      ? 'Reja nomini kiriting'
      : !isValidTime(input.start) || !isValidTime(input.end)
        ? 'Vaqtni SS:DD ko‘rinishida kiriting (masalan, 14:00)'
        : toMinutes(input.end) <= toMinutes(input.start)
          ? 'Tugash vaqti boshlanishidan keyin bo‘lishi kerak'
          : null;
    if (problem) {
      setError(problem);
      haptics.error();
      return;
    }
    if (existing) updateEvent(existing.id, input);
    else addEvent(input);
    haptics.success();
    closeScreen(router, '/reja');
  };

  const handleDelete = async () => {
    if (!existing) return;
    const ok = await confirmAction({
      title: 'Rejani o‘chirish',
      message: existing.repeat === 'none' ? `"${existing.title}" o‘chiriladi.` : `"${existing.title}" — barcha takrorlari bilan o‘chiriladi.`,
      confirmText: 'O‘chirish',
    });
    if (ok) {
      closeScreen(router, '/reja');
      deleteEvent(existing.id);
    }
  };

  if (params.id && !existing) {
    return (
      <View style={[styles.container, styles.center]}>
        <Stack.Screen options={{ title: 'Topilmadi' }} />
        <Text style={styles.muted}>Bu reja topilmadi yoki o‘chirilgan.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? 'Rejani tahrirlash' : 'Yangi reja' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {existing?.source === 'ai' && (
          <View style={styles.aiBadge}>
            <Ionicons name="sparkles" size={14} color={colors.violet} />
            <Text style={styles.aiBadgeText}>AI tuzgan reja — xohlagancha o‘zgartiring</Text>
          </View>
        )}
        <TextField label="Nomi" value={form.title} onChangeText={(v) => update('title', v)} placeholder="Masalan, Kutubxonada mustaqil o‘qish" autoFocus={!existing} />

        <DateField
          label="Sana"
          value={form.date}
          onChange={(v) => v && update('date', v)}
          quickOptions={[
            { label: 'Bugun', value: todayISO() },
            { label: 'Ertaga', value: addDaysISO(1) },
          ]}
        />

        <View style={styles.row}>
          <TimeField label="Boshlanishi" value={form.start} onChange={(v) => update('start', v)} />
          <TimeField label="Tugashi" value={form.end} onChange={(v) => update('end', v)} />
        </View>

        <FieldLabel>Takrorlanish</FieldLabel>
        <View style={styles.block}>
          <ChipSelect options={REPEATS} value={form.repeat} onChange={(v) => update('repeat', v)} />
        </View>

        <FieldLabel>Eslatma</FieldLabel>
        <View style={styles.block}>
          <ChipSelect
            options={REMINDER_OPTIONS}
            value={form.reminder === null ? 'none' : String(form.reminder)}
            onChange={(v) => update('reminder', v === 'none' ? null : Number(v))}
          />
          {!remindersOn && form.reminder !== null ? (
            <Text style={styles.hint} onPress={() => router.push('/bildirishnomalar')}>
              Eslatmalar hozir o‘chiq — yoqish uchun bosing.
            </Text>
          ) : null}
        </View>

        <TextField label="Izoh" optional value={form.note} onChangeText={(v) => update('note', v)} placeholder="Qo‘shimcha ma’lumot" />

        {error && (
          <View style={styles.errorBox} accessibilityRole="alert">
            <Ionicons name="alert-circle" size={18} color={colors.red} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {existing && <Button title="Rejani o‘chirish" icon="trash-outline" variant="danger" onPress={handleDelete} style={{ marginTop: spacing.md }} />}
      </ScrollView>
      <FormFooter>
        <Button title={existing ? 'O‘zgarishlarni saqlash' : 'Rejani saqlash'} onPress={handleSave} />
      </FormFooter>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  muted: { color: colors.textMuted, fontSize: textSize.callout },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  row: { flexDirection: 'row', gap: spacing.md },
  block: { marginBottom: spacing.md },
  hint: { ...typography.footnote, color: colors.blue, marginTop: spacing.sm },
  aiBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.violet + '1A', borderRadius: radius.md, padding: spacing.sm, marginBottom: spacing.md },
  aiBadgeText: { ...typography.footnote, color: colors.violet, fontWeight: '600' },
  errorBox: { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.red + '1A', borderWidth: 1, borderColor: colors.red + '55', borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  errorText: { flex: 1, color: colors.red, fontSize: textSize.subhead },
}));
