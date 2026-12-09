// KARTOCHKALAR — to'plamlar, progress va AI bilan yaratish.
//   ?doc=ID — hujjat sahifasidan kelganda material oldindan tanlangan

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { FieldLabel } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useDocumentsStore } from '@/features/documents/store';
import { generateCards, loadMaterial } from '@/features/studyCenter/aiStudy';
import { Card, ProgressBar, SectionTitle, Stat, useStudyStyles } from '@/features/studyCenter/components/ui';
import { confirmSendMaterial, ensureDocConsent } from '@/features/studyCenter/consent';
import { deckProgress, topicProgress } from '@/features/studyCenter/stats';
import { useCardsStore, useStudyDocsStore } from '@/features/studyCenter/stores';
import { useSubjects } from '@/features/studyCenter/subjects';
import type { MaterialRef } from '@/features/studyCenter/types';
import { todayISO } from '@/lib/dates';
import { showError } from '@/lib/dialog';
import { useColors } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

type Source = 'doc' | 'note' | 'subject';

export default function FlashcardsScreen() {
  const s = useStudyStyles();
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ doc?: string }>();
  const { decks, cards, addDeck } = useCardsStore(useShallow((s) => ({ decks: s.decks, cards: s.cards, addDeck: s.addDeck })));
  // Selektor yangi massiv qaytarmasin (aks holda cheksiz qayta chizish) — filtr useMemo da
  const allDocs = useStudyDocsStore((x) => x.docs);
  const docs = useMemo(() => allDocs.filter((d) => d.status === 'tayyor'), [allDocs]);
  const notes = useDocumentsStore((x) => x.notes);
  const subjects = useSubjects();
  const today = todayISO();
  const all = useMemo(() => deckProgress(cards, today), [cards, today]);
  const topics = useMemo(() => topicProgress(cards).slice(0, 6), [cards]);

  const [showGen, setShowGen] = useState(Boolean(params.doc));
  const [source, setSource] = useState<Source>('doc');
  const [docId, setDocId] = useState(params.doc ?? docs[0]?.id ?? '');
  const [noteId, setNoteId] = useState(notes[0]?.id ?? '');
  const [subject, setSubject] = useState(subjects[0] ?? '');
  const [count, setCount] = useState(15);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const create = async () => {
    const ref: MaterialRef | null = source === 'doc' ? (docId ? { type: 'doc', id: docId } : null) : source === 'note' ? (noteId ? { type: 'note', id: noteId } : null) : subject ? { type: 'subject', subject } : null;
    if (!ref) return;
    const m = await loadMaterial(ref);
    if (!m) return showError('Material topilmadi');
    if (ref.type === 'doc') {
      if (!(await ensureDocConsent(useStudyDocsStore.getState().docs.find((d) => d.id === ref.id)!))) return;
    } else if (m.pages.length > 0 && !(await confirmSendMaterial(m.title))) return;
    setBusy(true);
    abort.current = new AbortController();
    const r = await generateCards({ pages: m.pages, subject: m.subject || subject, count, signal: abort.current.signal });
    setBusy(false);
    if (!r.ok) return r.error !== 'To‘xtatildi.' && showError(r.error, 'Kartochkalar');
    const id = addDeck({ title: m.title, subject: m.subject || subject, material: ref }, r.cards);
    setShowGen(false);
    router.push({ pathname: '/oquv-markazi/toplam', params: { id } });
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Card style={{ flexDirection: 'row' }}>
        <Stat value={String(all.due)} label="bugun" tone="cyan" />
        <Stat value={String(all.total)} label="jami" tone="blue" />
        <Stat value={`${all.percent}%`} label="o‘zlashtirilgan" tone="green" />
      </Card>
      <View style={s.wrap}>
        <Button title={all.due ? `Takrorlash (${all.due})` : 'Takrorlash yo‘q'} icon="repeat" onPress={() => router.push('/oquv-markazi/takrorlash')} disabled={!all.due} style={s.flex} />
        <Button title="AI bilan yaratish" icon="sparkles" variant="secondary" onPress={() => setShowGen((v) => !v)} style={s.flex} />
      </View>

      {showGen && (
        <Card>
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
          {source === 'doc' && (docs.length ? <ChipSelect options={docs.map((d) => ({ value: d.id, label: d.title }))} value={docId} onChange={setDocId} /> : <Text style={s.muted}>Tayyor hujjat yo‘q.</Text>)}
          {source === 'note' && (notes.length ? <ChipSelect options={notes.map((n) => ({ value: n.id, label: n.title }))} value={noteId} onChange={setNoteId} /> : <Text style={s.muted}>Konspekt yo‘q.</Text>)}
          {source === 'subject' && (subjects.length ? <ChipSelect options={subjects.map((x) => ({ value: x, label: x }))} value={subject} onChange={setSubject} /> : <Text style={s.muted}>Fan yo‘q.</Text>)}
          <FieldLabel>Nechta</FieldLabel>
          <ChipSelect options={[10, 15, 20, 30].map((n) => ({ value: n, label: `${n} ta` }))} value={count} onChange={setCount} equalWidth />
          {busy ? (
            <>
              <View style={s.row}>
                <ActivityIndicator color={colors.cyan} />
                <Text style={s.text}>AI kartochkalar tuzyapti…</Text>
              </View>
              <Button title="To‘xtatish" icon="stop" variant="secondary" onPress={() => abort.current?.abort()} />
            </>
          ) : (
            <Button title="Yaratish" icon="sparkles" onPress={create} />
          )}
        </Card>
      )}

      {topics.length > 0 && (
        <>
          <SectionTitle>O‘rganilgan mavzular</SectionTitle>
          <Card>
            {topics.map((t) => (
              <View key={t.topic} style={{ gap: 4 }}>
                <View style={s.between}>
                  <Text style={[s.text, s.flex]} numberOfLines={1}>
                    {t.topic}
                  </Text>
                  <Text style={s.muted}>
                    {t.learned}/{t.total}
                  </Text>
                </View>
                <ProgressBar percent={(t.learned / t.total) * 100} tone="green" />
              </View>
            ))}
          </Card>
        </>
      )}

      <SectionTitle>To‘plamlar</SectionTitle>
      {decks.length === 0 ? (
        <EmptyState icon="albums-outline" title="Hali kartochka yo‘q" text="AI hujjat yoki konspektdan savol–javob kartochkalari tuzadi. Takrorlash tizimi ularni kerakli kunda eslatadi." />
      ) : (
        decks.map((d) => {
          const p = deckProgress(cards.filter((c) => c.deckId === d.id), today);
          return (
            <Card key={d.id} onPress={() => router.push({ pathname: '/oquv-markazi/toplam', params: { id: d.id } })} label={`To‘plam: ${d.title}`}>
              <View style={s.between}>
                <Text style={[s.title, s.flex]} numberOfLines={1}>
                  {d.title}
                </Text>
                {p.due > 0 && <Text style={[s.muted, { color: colors.cyan, fontWeight: '700' }]}>{p.due} ta bugun</Text>}
              </View>
              <Text style={s.muted}>
                {[d.subject, `${p.total} ta`, `yangi ${p.yangi}`, `o‘rganilmoqda ${p.organilmoqda}`, `o‘zlashtirilgan ${p.ozlashtirilgan}`].filter(Boolean).join(' · ')}
              </Text>
              <ProgressBar percent={p.percent} tone="green" />
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}
