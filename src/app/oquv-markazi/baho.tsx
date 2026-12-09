// BAHO QO'SHISH / TAHRIRLASH.
//   ?id=ID — tahrirlash;  ?subject=Fizika — fan oldindan tanlangan

import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { DateField } from '@/components/form/DateField';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { FormFooter } from '@/components/ui/FormFooter';
import { useStudyStyles } from '@/features/studyCenter/components/ui';
import { useAcademicStore } from '@/features/studyCenter/stores';
import { useSubjects } from '@/features/studyCenter/subjects';
import { addDaysISO, todayISO } from '@/lib/dates';
import { confirmAction } from '@/lib/confirm';
import { bandFor, GRADE_TYPES, type GradeType } from '@/lib/gpa';
import { closeScreen } from '@/lib/navigation';
import { useShallow } from 'zustand/react/shallow';

const num = (v: string) => Number(v.replace(',', '.'));

export default function GradeScreen() {
  const s = useStudyStyles();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; subject?: string }>();
  const existing = useAcademicStore((x) => x.grades.find((g) => g.id === params.id));
  const { addGrade, updateGrade, deleteGrade, scale } = useAcademicStore(useShallow((s) => ({ addGrade: s.addGrade, updateGrade: s.updateGrade, deleteGrade: s.deleteGrade, scale: s.scale })));
  const subjects = useSubjects();

  const [subject, setSubject] = useState(existing?.subject ?? params.subject ?? subjects[0] ?? '');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [score, setScore] = useState(existing ? String(existing.score) : '');
  const [max, setMax] = useState(existing ? String(existing.maxScore) : '100');
  const [type, setType] = useState<GradeType>(existing?.type ?? 'joriy');
  const [weight, setWeight] = useState(existing?.weight ?? 1);
  const [date, setDate] = useState<string | null>(existing?.date ?? todayISO());
  const [error, setError] = useState<string | null>(null);

  const sc = num(score);
  const mx = num(max);
  const valid = subject.trim() && Number.isFinite(sc) && Number.isFinite(mx) && mx > 0 && sc >= 0 && sc <= mx && score.trim() !== '';
  const percent = valid ? Math.round((sc / mx) * 1000) / 10 : null;

  const save = () => {
    if (!valid) return setError(mx > 0 && sc > mx ? 'Ball maksimaldan katta bo‘lmasin' : 'Fan va ballni to‘g‘ri kiriting');
    if (!date || date > todayISO()) return setError('Sana bugun yoki o‘tgan kun bo‘lsin');
    const input = { subject: subject.trim(), title: title.trim() || GRADE_TYPES.find((t) => t.value === type)!.label, score: sc, maxScore: mx, weight, type, date };
    if (existing) updateGrade(existing.id, input);
    else addGrade(input);
    closeScreen(router, '/oquv-markazi/akademik');
  };

  const remove = async () => {
    if (!existing || !(await confirmAction({ title: 'Bahoni o‘chirish', message: `${existing.subject}: ${existing.score}/${existing.maxScore}`, confirmText: 'O‘chirish', destructive: true }))) return;
    deleteGrade(existing.id);
    closeScreen(router, '/oquv-markazi/akademik');
  };

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: existing ? 'Bahoni tahrirlash' : 'Yangi baho' }} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {subjects.length > 0 && (
          <>
            <FieldLabel>Fan</FieldLabel>
            <ChipSelect options={subjects.map((x) => ({ value: x, label: x }))} value={subject} onChange={setSubject} />
          </>
        )}
        <TextField label={subjects.length ? 'Yoki fan nomi' : 'Fan'} value={subject} onChangeText={setSubject} />
        <TextField label="Nomi" optional value={title} onChangeText={setTitle} placeholder="Masalan: 1-oraliq nazorat" />
        <View style={s.row}>
          <View style={s.flex}>
            <TextField label="Ball" value={score} onChangeText={setScore} keyboardType="decimal-pad" placeholder="85" />
          </View>
          <View style={s.flex}>
            <TextField label="Maksimal" value={max} onChangeText={setMax} keyboardType="decimal-pad" />
          </View>
        </View>
        {percent !== null && (
          <Text style={s.muted}>
            {percent}% → {bandFor(percent, scale).label} ({scale.name})
          </Text>
        )}
        <FieldLabel>Turi</FieldLabel>
        <ChipSelect options={GRADE_TYPES} value={type} onChange={setType} />
        <FieldLabel>Ulushi (o‘rtachaga ta’siri)</FieldLabel>
        <ChipSelect options={[1, 2, 3].map((w) => ({ value: w, label: `×${w}` }))} value={weight} onChange={setWeight} equalWidth />
        <DateField label="Sana" value={date} onChange={setDate} quickOptions={[{ label: 'Bugun', value: todayISO() }, { label: 'Kecha', value: addDaysISO(-1) }]} />
        {error && <Text style={s.error}>{error}</Text>}
        {existing && <Button title="O‘chirish" icon="trash-outline" variant="danger" onPress={remove} />}
      </ScrollView>
      <FormFooter>
        <Button title="Saqlash" icon="checkmark" onPress={save} />
      </FormFooter>
    </KeyboardAvoidingView>
  );
}
