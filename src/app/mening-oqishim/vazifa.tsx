// VAZIFA QO'SHISH / TAHRIRLASH formasi.
//   /mening-oqishim/vazifa        → yangi vazifa
//   /mening-oqishim/vazifa?id=abc → mavjud vazifani tahrirlash

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { DateField } from '@/components/form/DateField';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { FormFooter } from '@/components/ui/FormFooter';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';
import { useScheduleStore } from '@/features/schedule/store';
import { useStudyStore, useTask } from '@/features/study/store';
import { PRIORITIES, TASK_KINDS, type TaskInput } from '@/features/study/types';
import { addDaysISO, todayISO } from '@/lib/dates';
import { confirmAction } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { closeScreen } from '@/lib/navigation';

export default function TaskFormScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { id, kind: kindParam } = useLocalSearchParams<{ id?: string; kind?: string }>();
  const existing = useTask(id);

  const addTask = useStudyStore((s) => s.addTask);
  const updateTask = useStudyStore((s) => s.updateTask);
  const deleteTask = useStudyStore((s) => s.deleteTask);
  const toggleTask = useStudyStore((s) => s.toggleTask);

  // Fan nomlari dars jadvalidan olinadi — tez tanlash uchun
  const lessons = useScheduleStore((s) => s.lessons);
  const subjects = useMemo(
    () => [...new Set(lessons.map((l) => l.subject))].sort().map((s) => ({ value: s, label: s })),
    [lessons],
  );

  const [form, setForm] = useState<TaskInput>(() => ({
    title: existing?.title ?? '',
    kind: existing?.kind ?? (kindParam === 'imtihon' ? 'imtihon' : 'vazifa'),
    subject: existing?.subject ?? '',
    dueDate: existing ? existing.dueDate : todayISO(),
    priority: existing?.priority ?? 'orta',
    note: existing?.note ?? '',
  }));
  const [error, setError] = useState<string | null>(null);

  const update = <K extends keyof TaskInput>(key: K, value: TaskInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

  const handleSave = () => {
    const cleaned: TaskInput = {
      ...form,
      title: form.title.trim(),
      subject: form.subject.trim(),
      note: form.note.trim(),
    };
    if (!cleaned.title) {
      setError(form.kind === 'imtihon' ? 'Imtihon nomini kiriting' : 'Vazifa nomini kiriting');
      haptics.error();
      return;
    }
    if (existing) updateTask(existing.id, cleaned);
    else addTask(cleaned);
    haptics.success();
    closeScreen(router, { pathname: '/reja', params: { view: 'vazifalar' } });
  };

  const handleDelete = async () => {
    if (!existing) return;
    const ok = await confirmAction({
      title: 'Vazifani o‘chirish',
      message: `"${existing.title}" o‘chiriladi.`,
      confirmText: 'O‘chirish',
    });
    if (ok) {
      closeScreen(router, { pathname: '/reja', params: { view: 'vazifalar' } });
      deleteTask(existing.id);
    }
  };

  if (id && !existing) {
    return (
      <View style={[styles.container, styles.center]}>
        <Stack.Screen options={{ title: 'Topilmadi' }} />
        <Text style={styles.muted}>Bu vazifa topilmadi yoki o‘chirilgan.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? (form.kind === 'imtihon' ? 'Imtihonni tahrirlash' : 'Vazifani tahrirlash') : form.kind === 'imtihon' ? 'Yangi imtihon' : 'Yangi vazifa' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <FieldLabel>Turi</FieldLabel>
        <View style={styles.block}>
          <ChipSelect options={TASK_KINDS} value={form.kind ?? 'vazifa'} onChange={(v) => update('kind', v)} equalWidth />
        </View>

        <TextField
          label={form.kind === 'imtihon' ? 'Imtihon' : 'Vazifa'}
          value={form.title}
          onChangeText={(v) => update('title', v)}
          placeholder={form.kind === 'imtihon' ? 'Masalan, Oliy matematika — yakuniy' : 'Masalan, Referat yozish'}
          autoFocus={!existing}
        />

        <TextField
          label="Fan"
          optional
          value={form.subject}
          onChangeText={(v) => update('subject', v)}
          placeholder="Masalan, Falsafa"
        />
        {subjects.length > 0 && (
          <View style={styles.block}>
            <ChipSelect options={subjects} value={form.subject} onChange={(v) => update('subject', v)} />
          </View>
        )}

        <DateField
          label={form.kind === 'imtihon' ? 'Imtihon sanasi' : 'Muddat'}
          value={form.dueDate}
          onChange={(v) => update('dueDate', v)}
          quickOptions={[
            { label: 'Bugun', value: todayISO() },
            { label: 'Ertaga', value: addDaysISO(1) },
            { label: '1 haftadan so‘ng', value: addDaysISO(7) },
            { label: 'Muddatsiz', value: null },
          ]}
        />

        <FieldLabel>Muhimlik darajasi</FieldLabel>
        <View style={styles.block}>
          <ChipSelect options={PRIORITIES} value={form.priority} onChange={(v) => update('priority', v)} equalWidth />
        </View>

        <TextField
          label="Izoh"
          optional
          value={form.note}
          onChangeText={(v) => update('note', v)}
          placeholder="Qo‘shimcha ma’lumot"
          multiline
          style={{ minHeight: 90, textAlignVertical: 'top' }}
        />

        {error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.red} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {existing && (
          <>
            <Button
              title={existing.done ? 'Bajarilmagan deb belgilash' : 'Bajarildi deb belgilash'}
              icon={existing.done ? 'arrow-undo-outline' : 'checkmark-circle-outline'}
              variant="secondary"
              onPress={() => {
                toggleTask(existing.id);
                closeScreen(router, { pathname: '/reja', params: { view: 'vazifalar' } });
              }}
              style={styles.gap}
            />
            <Button
              title="Vazifani o‘chirish"
              icon="trash-outline"
              variant="danger"
              onPress={handleDelete}
              style={styles.gap}
            />
          </>
        )}
      </ScrollView>
      <FormFooter>
        <Button title={existing ? 'O‘zgarishlarni saqlash' : 'Vazifani qo‘shish'} onPress={handleSave} />
      </FormFooter>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  muted: { color: colors.textMuted, fontSize: textSize.callout },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  block: { marginTop: -spacing.sm, marginBottom: spacing.md },
  gap: { marginTop: spacing.md },
  errorBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.red + '1A',
    borderWidth: 1,
    borderColor: colors.red + '55',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: { flex: 1, color: colors.red, fontSize: textSize.subhead },
}));
