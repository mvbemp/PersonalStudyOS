// DARS QO'SHISH / TAHRIRLASH formasi.
//
// Bu ekran ikki xil ochiladi:
//   /dars-jadvali/dars?day=3  → yangi dars (chorshanba tanlangan holda)
//   /dars-jadvali/dars?id=abc → mavjud darsni tahrirlash
//
// Saqlashdan oldin forma tekshiriladi: fan nomi, vaqt formati,
// tugash > boshlanish va boshqa dars bilan vaqt to'qnashmasligi.

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { TimeField } from '@/components/form/TimeField';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';
import { useLesson, useScheduleStore } from '@/features/schedule/store';
import { LESSON_TYPES, type LessonInput } from '@/features/schedule/types';
import { validateLesson, WEEK_DAYS } from '@/features/schedule/utils';
import { confirmAction } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { closeScreen } from '@/lib/navigation';

const dayOptions = WEEK_DAYS.map((d) => ({ value: d.day, label: d.short }));
const typeOptions = LESSON_TYPES.map((t) => ({ value: t, label: t }));

export default function LessonFormScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; day?: string }>();

  const existing = useLesson(params.id);
  const isEditing = Boolean(existing);

  const lessons = useScheduleStore((s) => s.lessons);
  const addLesson = useScheduleStore((s) => s.addLesson);
  const updateLesson = useScheduleStore((s) => s.updateLesson);
  const deleteLesson = useScheduleStore((s) => s.deleteLesson);

  // Formaning boshlang'ich qiymatlari: tahrirlashda — darsning o'zi, yangisida — bo'sh
  const [form, setForm] = useState<LessonInput>(() => ({
    day: existing?.day ?? (params.day !== undefined ? Number(params.day) : new Date().getDay()),
    start: existing?.start ?? '',
    end: existing?.end ?? '',
    subject: existing?.subject ?? '',
    room: existing?.room ?? '',
    teacher: existing?.teacher ?? '',
    type: existing?.type ?? 'Ma’ruza',
  }));
  const [error, setError] = useState<string | null>(null);

  // Bitta maydonni o'zgartirish uchun yordamchi
  const update = <K extends keyof LessonInput>(key: K, value: LessonInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null); // foydalanuvchi tuzatishni boshlasa — xato xabarini yashiramiz
  };

  const handleSave = () => {
    const cleaned: LessonInput = {
      ...form,
      subject: form.subject.trim(),
      room: form.room.trim(),
      teacher: form.teacher.trim(),
    };
    const problem = validateLesson(cleaned, lessons, existing?.id);
    if (problem) {
      setError(problem);
      haptics.error();
      return;
    }
    if (existing) updateLesson(existing.id, cleaned);
    else addLesson(cleaned);
    haptics.success();
    closeScreen(router, { pathname: '/reja', params: { view: 'jadval' } });
  };

  const handleDelete = async () => {
    if (!existing) return;
    const ok = await confirmAction({
      title: 'Darsni o‘chirish',
      message: `"${existing.subject}" darsi jadvaldan o‘chiriladi.`,
      confirmText: 'O‘chirish',
    });
    if (ok) {
      // Avval ekranni yopamiz, keyin o'chiramiz — shunda "Dars topilmadi" chaqnamaydi
      closeScreen(router, { pathname: '/reja', params: { view: 'jadval' } });
      deleteLesson(existing.id);
    }
  };

  // id berilgan, lekin bunday dars yo'q (masalan, allaqachon o'chirilgan)
  if (params.id && !existing) {
    return (
      <View style={[styles.container, styles.center]}>
        <Stack.Screen options={{ title: 'Dars topilmadi' }} />
        <Text style={styles.notFound}>Bu dars topilmadi yoki o‘chirilgan.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ title: isEditing ? 'Darsni tahrirlash' : 'Yangi dars' }} />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextField
          label="Fan nomi"
          value={form.subject}
          onChangeText={(v) => update('subject', v)}
          placeholder="Masalan, Oliy matematika"
          autoFocus={!isEditing}
          returnKeyType="next"
        />

        <FieldLabel>Hafta kuni</FieldLabel>
        <View style={styles.block}>
          <ChipSelect
            options={dayOptions}
            value={form.day}
            onChange={(v) => update('day', v)}
            equalWidth
          />
        </View>

        <View style={styles.row}>
          <TimeField label="Boshlanishi" value={form.start} onChange={(v) => update('start', v)} />
          <TimeField label="Tugashi" value={form.end} onChange={(v) => update('end', v)} />
        </View>

        <FieldLabel>Dars turi</FieldLabel>
        <View style={styles.block}>
          <ChipSelect options={typeOptions} value={form.type} onChange={(v) => update('type', v)} />
        </View>

        <TextField
          label="Xona"
          optional
          value={form.room}
          onChangeText={(v) => update('room', v)}
          placeholder="Masalan, 204-xona"
        />
        <TextField
          label="O‘qituvchi"
          optional
          value={form.teacher}
          onChangeText={(v) => update('teacher', v)}
          placeholder="Masalan, Karimov A."
        />

        {error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.red} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Pressable
          onPress={handleSave}
          style={({ pressed }) => [styles.saveButton, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
        >
          <Text style={styles.saveText}>{isEditing ? 'O‘zgarishlarni saqlash' : 'Darsni qo‘shish'}</Text>
        </Pressable>

        {isEditing && (
          <Pressable
            onPress={handleDelete}
            style={({ pressed }) => [styles.deleteButton, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
          >
            <Ionicons name="trash-outline" size={17} color={colors.red} />
            <Text style={styles.deleteText}>Darsni o‘chirish</Text>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFound: {
    color: colors.textMuted,
    fontSize: textSize.callout,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  block: {
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.red + '1A',
    borderWidth: 1,
    borderColor: colors.red + '55',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    flex: 1,
    color: colors.red,
    fontSize: textSize.subhead,
    lineHeight: 20,
  },
  saveButton: {
    backgroundColor: colors.blue,
    borderRadius: radius.lg,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  saveText: {
    color: colors.onAccent,
    fontSize: textSize.body,
    fontWeight: '700',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.red + '55',
    paddingVertical: 14,
    marginTop: spacing.md,
  },
  deleteText: {
    color: colors.red,
    fontSize: textSize.callout,
    fontWeight: '600',
  },
}));
