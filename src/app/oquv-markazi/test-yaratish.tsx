// TEST YARATISH — material (hujjat, konspekt yoki fan), savollar soni va qiyinlik darajasi.
//   ?doc=ID | ?note=ID | ?subject=Fizika — material oldindan tanlangan

import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { FieldLabel } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useDocumentsStore } from '@/features/documents/store';
import { generateQuiz, loadMaterial } from '@/features/studyCenter/aiStudy';
import { Card, Notice, ProgressBar, useStudyStyles } from '@/features/studyCenter/components/ui';
import { confirmSendMaterial, ensureDocConsent } from '@/features/studyCenter/consent';
import { useQuizStore, useStudyDocsStore } from '@/features/studyCenter/stores';
import { useSubjects } from '@/features/studyCenter/subjects';
import { DIFFICULTIES, QUIZ_SIZES, type Difficulty, type MaterialRef } from '@/features/studyCenter/types';
import { showError } from '@/lib/dialog';
import { useColors } from '@/theme';

type Source = 'doc' | 'note' | 'subject';

export default function CreateQuizScreen() {
  const s = useStudyStyles();
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ doc?: string; note?: string; subject?: string }>();
  // Selektor yangi massiv qaytarmasin (aks holda cheksiz qayta chizish) — filtr useMemo da
  const allDocs = useStudyDocsStore((x) => x.docs);
  const docs = useMemo(() => allDocs.filter((d) => d.status === 'tayyor'), [allDocs]);
  const notes = useDocumentsStore((x) => x.notes);
  const subjects = useSubjects();
  const addQuiz = useQuizStore((x) => x.addQuiz);

  const [source, setSource] = useState<Source>(params.note ? 'note' : params.subject ? 'subject' : 'doc');
  const [docId, setDocId] = useState(params.doc ?? docs[0]?.id ?? '');
  const [noteId, setNoteId] = useState(params.note ?? notes[0]?.id ?? '');
  const [subject, setSubject] = useState(params.subject ?? subjects[0] ?? '');
  const [count, setCount] = useState<number>(10);
  const [difficulty, setDifficulty] = useState<Difficulty>('orta');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const ref: MaterialRef | null = source === 'doc' ? (docId ? { type: 'doc', id: docId } : null) : source === 'note' ? (noteId ? { type: 'note', id: noteId } : null) : subject ? { type: 'subject', subject } : null;

  const create = async () => {
    if (!ref) return;
    const material = await loadMaterial(ref);
    if (!material) return showError('Material topilmadi');
    if (ref.type === 'doc') {
      const doc = useStudyDocsStore.getState().docs.find((d) => d.id === ref.id)!;
      if (!(await ensureDocConsent(doc))) return;
    } else if (material.pages.length > 0 && !(await confirmSendMaterial(material.title))) return;

    setBusy(true);
    abort.current = new AbortController();
    const r = await generateQuiz({ pages: material.pages, subject: material.subject || subject, count, difficulty, signal: abort.current.signal, onProgress: (done, total) => setProgress(done / total) });
    setBusy(false);
    if (!r.ok) return r.error !== 'To‘xtatildi.' && showError(r.error, 'Test yaratilmadi');
    const id = addQuiz({ title: material.title, subject: material.subject || (ref.type === 'subject' ? ref.subject : ''), difficulty, material: ref, purpose: 'mashq', questions: r.questions });
    router.replace({ pathname: '/oquv-markazi/test', params: { id } });
  };

  const subjectMaterial = source === 'subject' ? docs.filter((d) => d.subject.toLowerCase() === subject.toLowerCase()).length + notes.filter((n) => n.subject.toLowerCase() === subject.toLowerCase()).length : 0;

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Stack.Screen options={{ title: 'Yangi test' }} />
      <FieldLabel>Material</FieldLabel>
      <SegmentedControl
        options={[
          { value: 'doc', label: 'Hujjat' },
          { value: 'note', label: 'Konspekt' },
          { value: 'subject', label: 'Fan' },
        ]}
        value={source}
        onChange={setSource}
        accessibilityLabel="Material turi"
      />
      <Card>
        {source === 'doc' &&
          (docs.length ? <ChipSelect options={docs.map((d) => ({ value: d.id, label: d.title }))} value={docId} onChange={setDocId} /> : <Text style={s.muted}>Tayyor hujjat yo‘q. Avval «PDF va hujjatlar» bo‘limida hujjat qo‘shing.</Text>)}
        {source === 'note' && (notes.length ? <ChipSelect options={notes.map((n) => ({ value: n.id, label: n.title }))} value={noteId} onChange={setNoteId} /> : <Text style={s.muted}>Konspekt yo‘q.</Text>)}
        {source === 'subject' &&
          (subjects.length ? (
            <>
              <ChipSelect options={subjects.map((x) => ({ value: x, label: x }))} value={subject} onChange={setSubject} />
              <Text style={s.muted}>
                {subjectMaterial
                  ? `Shu fanga tegishli ${subjectMaterial} ta hujjat/konspekt asosida.`
                  : 'Bu fan bo‘yicha material yo‘q — AI fanning umumiy dasturi bo‘yicha savol tuzadi.'}
              </Text>
            </>
          ) : (
            <Text style={s.muted}>Fanlar dars jadvali va vazifalardan olinadi.</Text>
          ))}
      </Card>

      <FieldLabel>Savollar soni</FieldLabel>
      <ChipSelect options={QUIZ_SIZES.map((n) => ({ value: n, label: `${n} ta` }))} value={count} onChange={setCount} equalWidth />
      <FieldLabel>Daraja</FieldLabel>
      <SegmentedControl options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} accessibilityLabel="Qiyinlik darajasi" />

      {count >= 20 && <Notice tone="blue">{count} ta savol {Math.ceil(count / 10)} ta so‘rovda tuziladi (har biri 10 tadan) — bepul limitni tejash uchun.</Notice>}

      {busy ? (
        <Card>
          <View style={s.row}>
            <ActivityIndicator color={colors.violet} />
            <Text style={s.text}>AI savollar tuzyapti… {Math.round(progress * count)}/{count}</Text>
          </View>
          <ProgressBar percent={progress * 100} tone="violet" />
          <Button title="To‘xtatish" icon="stop" variant="secondary" onPress={() => abort.current?.abort()} />
        </Card>
      ) : (
        <Button title="Test yaratish" icon="sparkles" onPress={create} disabled={!ref} />
      )}
    </ScrollView>
  );
}
