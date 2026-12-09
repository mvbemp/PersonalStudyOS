// IMTIHONGA TAYYORGARLIK — rejalar ro'yxati va yangisini boshlash.
// Imtihon «Mening o'qishim» bo'limidagi imtihon vazifasi bilan bog'lanadi (yangisi ham o'sha yerga qo'shiladi).
//   ?task=ID — shu imtihon oldindan tanlangan

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { DateField } from '@/components/form/DateField';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card, ProgressBar, SectionTitle, toneForPercent, useStudyStyles } from '@/features/studyCenter/components/ui';
import { useExamPrepStore } from '@/features/studyCenter/stores';
import { useSubjects } from '@/features/studyCenter/subjects';
import { useStudyStore } from '@/features/study/store';
import { addDaysISO, daysBetween, formatShortDate, todayISO } from '@/lib/dates';
import { showError } from '@/lib/dialog';
import { useColors } from '@/theme';

export default function ExamPrepListScreen() {
  const s = useStudyStyles();
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ task?: string }>();
  const preps = useExamPrepStore((x) => x.preps);
  const addPrep = useExamPrepStore((x) => x.addPrep);
  const tasks = useStudyStore((x) => x.tasks);
  const addTask = useStudyStore((x) => x.addTask);
  const subjects = useSubjects();
  const today = todayISO();
  const exams = tasks.filter((t) => t.kind === 'imtihon' && !t.done && t.dueDate && t.dueDate > today && !preps.some((p) => p.taskId === t.id));

  const [mode, setMode] = useState<'existing' | 'new'>(params.task || exams.length ? 'existing' : 'new');
  const [taskId, setTaskId] = useState(params.task ?? exams[0]?.id ?? '');
  const [subject, setSubject] = useState(subjects[0] ?? '');
  const [customSubject, setCustomSubject] = useState('');
  const [date, setDate] = useState<string | null>(addDaysISO(7));

  const start = () => {
    let id: string;
    let subj: string;
    if (mode === 'existing') {
      const t = tasks.find((x) => x.id === taskId);
      if (!t) return showError('Imtihonni tanlang');
      id = t.id;
      subj = t.subject || t.title;
    } else {
      subj = customSubject.trim() || subject;
      if (!subj) return showError('Fanni tanlang yoki yozing');
      if (!date || date <= today) return showError('Imtihon sanasi kelajakda bo‘lsin');
      id = addTask({ title: `${subj} imtihoni`, kind: 'imtihon', subject: subj, dueDate: date, priority: 'yuqori', note: '' });
    }
    const prepId = addPrep({ taskId: id, subject: subj, topics: [] });
    router.push({ pathname: '/oquv-markazi/tayyorgarlik', params: { id: prepId } });
  };

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={s.title}>Yangi tayyorgarlik</Text>
          <ChipSelect
            options={[
              { value: 'existing', label: 'Mavjud imtihon' },
              { value: 'new', label: 'Yangi imtihon' },
            ]}
            value={mode}
            onChange={setMode}
          />
          {mode === 'existing' ? (
            exams.length ? (
              <ChipSelect options={exams.map((t) => ({ value: t.id, label: `${t.title} · ${formatShortDate(t.dueDate!)}` }))} value={taskId} onChange={setTaskId} />
            ) : (
              <Text style={s.muted}>Rejasiz imtihon yo‘q. «Yangi imtihon» ni tanlang.</Text>
            )
          ) : (
            <>
              {subjects.length > 0 && (
                <>
                  <FieldLabel>Fan</FieldLabel>
                  <ChipSelect options={subjects.map((x) => ({ value: x, label: x }))} value={subject} onChange={setSubject} />
                </>
              )}
              <TextField label="Yoki fan nomini yozing" optional value={customSubject} onChangeText={setCustomSubject} placeholder="Masalan: Oliy matematika" />
              <DateField
                label="Imtihon sanasi"
                value={date}
                onChange={setDate}
                quickOptions={[
                  { label: '1 haftadan keyin', value: addDaysISO(7) },
                  { label: '2 haftadan keyin', value: addDaysISO(14) },
                  { label: '1 oydan keyin', value: addDaysISO(30) },
                ]}
              />
              <Text style={s.muted}>Imtihon «Mening o‘qishim» bo‘limiga ham qo‘shiladi va eslatmalar ishlaydi.</Text>
            </>
          )}
          <Button title="Boshlash" icon="flag-outline" onPress={start} disabled={mode === 'existing' && !exams.length} />
        </Card>

        <SectionTitle>Tayyorgarlik rejalari</SectionTitle>
        {preps.length === 0 ? (
          <EmptyState icon="flag-outline" title="Hali reja yo‘q" text="Fan va imtihon sanasini tanlang — AI mavzularni ajratadi, bilim darajangizni tekshiradi va bo‘sh vaqtingizga mos reja tuzadi." />
        ) : (
          preps.map((p) => {
            const t = tasks.find((x) => x.id === p.taskId);
            const checked = p.topics.filter((x) => x.mastery !== null);
            const avg = checked.length ? Math.round(checked.reduce((n, x) => n + x.mastery!, 0) / checked.length) : null;
            const left = t?.dueDate ? daysBetween(today, t.dueDate) : null;
            return (
              <Card key={p.id} onPress={() => router.push({ pathname: '/oquv-markazi/tayyorgarlik', params: { id: p.id } })} label={`Tayyorgarlik: ${p.subject}`}>
                <View style={s.between}>
                  <Text style={[s.title, s.flex]} numberOfLines={1}>
                    {t?.title ?? p.subject}
                  </Text>
                  <Text style={[s.muted, { color: left !== null && left <= 3 ? colors.red : colors.amber, fontWeight: '700' }]}>
                    {left === null ? '' : left < 0 ? 'o‘tdi' : left === 0 ? 'bugun' : `${left} kun`}
                  </Text>
                </View>
                <Text style={s.muted}>
                  {p.topics.length} mavzu · {avg === null ? 'daraja tekshirilmagan' : `bilim darajasi ${avg}%`} · {p.planEventIds.length} seans rejada
                </Text>
                {avg !== null && <ProgressBar percent={avg} tone={toneForPercent(avg)} />}
              </Card>
            );
          })
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
