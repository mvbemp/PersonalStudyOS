// TAYYORGARLIK REJASI — mavzular, bilim darajasini tekshirish (diagnostika testi),
// zaif mavzular va bo'sh vaqtlarga mos shaxsiy reja (kalendarga saqlanadi).

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { usePlannerStore } from '@/features/planner/store';
import { freeSlotsFor } from '@/features/planner/freeTime';
import { generateCards, generateQuiz, loadMaterial, suggestTopics } from '@/features/studyCenter/aiStudy';
import { Card, Notice, ProgressBar, SectionTitle, toneForPercent, useStudyStyles } from '@/features/studyCenter/components/ui';
import { confirmSendMaterial } from '@/features/studyCenter/consent';
import { buildPrepPlan, type PrepSession } from '@/features/studyCenter/prepPlan';
import { WEAK_THRESHOLD } from '@/features/studyCenter/stats';
import { useCardsStore, useExamPrepStore, useQuizStore } from '@/features/studyCenter/stores';
import { useStudyStore } from '@/features/study/store';
import { addDaysISO, daysBetween, formatShortDate, todayISO } from '@/lib/dates';
import { confirmAction } from '@/lib/confirm';
import { showError, showInfo } from '@/lib/dialog';
import { closeScreen } from '@/lib/navigation';
import { normalize } from '@/lib/search';
import { makeStyles, radius, spacing, typography, useColors } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

export default function PrepScreen() {
  const s = useStudyStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const prep = useExamPrepStore((x) => x.preps.find((p) => p.id === id));
  const { updatePrep, deletePrep } = useExamPrepStore(useShallow((s) => ({ updatePrep: s.updatePrep, deletePrep: s.deletePrep })));
  const task = useStudyStore((x) => x.tasks.find((t) => t.id === prep?.taskId));
  const events = usePlannerStore((x) => x.events);
  const [newTopic, setNewTopic] = useState('');
  const [busy, setBusy] = useState<null | 'topics' | 'quiz' | 'cards'>(null);
  const [preview, setPreview] = useState<PrepSession[] | null>(null);
  const abort = useRef<AbortController | null>(null);
  const today = todayISO();

  const planned = useMemo(() => events.filter((e) => prep?.planEventIds.includes(e.id)).sort((a, b) => (a.date + a.start < b.date + b.start ? -1 : 1)), [events, prep]);

  if (!prep) return <Text style={[s.muted, { padding: spacing.lg }]}>Reja topilmadi.</Text>;
  const examDate = task?.dueDate ?? null;
  const left = examDate ? daysBetween(today, examDate) : null;
  const weak = prep.topics.filter((t) => t.mastery !== null && t.mastery < WEAK_THRESHOLD);
  const untested = prep.topics.filter((t) => t.mastery === null);

  // Material: shu fanga tegishli hujjatlar va konspektlar (ruxsat berilganlari)
  const material = async () => {
    const m = await loadMaterial({ type: 'subject', subject: prep.subject });
    if (m && m.pages.length > 0 && !(await confirmSendMaterial(`${prep.subject} materiallari`))) return null;
    return m;
  };

  const aiTopics = async () => {
    const m = await material();
    if (!m) return;
    setBusy('topics');
    abort.current = new AbortController();
    const r = await suggestTopics(prep.subject, m.pages, abort.current.signal);
    setBusy(null);
    if (!r.ok) return showError(r.error, 'Mavzular');
    const existing = new Set(prep.topics.map((t) => normalize(t.name)));
    updatePrep(prep.id, { topics: [...prep.topics, ...r.topics.filter((t) => !existing.has(normalize(t))).map((name) => ({ name, mastery: null }))] });
  };

  const addTopic = () => {
    const name = newTopic.trim().slice(0, 80);
    if (!name || prep.topics.some((t) => normalize(t.name) === normalize(name))) return;
    updatePrep(prep.id, { topics: [...prep.topics, { name, mastery: null }] });
    setNewTopic('');
  };

  const diagnose = async (onlyWeak = false) => {
    const topics = (onlyWeak ? weak : prep.topics).map((t) => t.name);
    if (!topics.length) return;
    const m = await material();
    if (!m) return;
    setBusy('quiz');
    abort.current = new AbortController();
    const count = Math.min(20, Math.max(5, topics.length * 2));
    const r = await generateQuiz({ pages: m.pages, subject: prep.subject, count, difficulty: 'orta', topics, signal: abort.current.signal });
    setBusy(null);
    if (!r.ok) return showError(r.error, 'Test');
    const quizId = useQuizStore.getState().addQuiz({ title: `${prep.subject}: ${onlyWeak ? 'zaif mavzular' : 'bilim darajasi'}`, subject: prep.subject, difficulty: 'orta', material: { type: 'subject', subject: prep.subject }, purpose: 'diagnostika', examPrepId: prep.id, questions: r.questions });
    updatePrep(prep.id, { diagnosticQuizId: quizId });
    router.push({ pathname: '/oquv-markazi/test', params: { id: quizId } });
  };

  const weakCards = async () => {
    const m = await material();
    if (!m) return;
    setBusy('cards');
    abort.current = new AbortController();
    const r = await generateCards({ pages: m.pages, subject: prep.subject, count: Math.min(20, weak.length * 5), topics: weak.map((t) => t.name), signal: abort.current.signal });
    setBusy(null);
    if (!r.ok) return showError(r.error, 'Kartochkalar');
    const deckId = useCardsStore.getState().addDeck({ title: `${prep.subject}: zaif mavzular`, subject: prep.subject }, r.cards);
    router.push({ pathname: '/oquv-markazi/toplam', params: { id: deckId } });
  };

  const makePlan = () => {
    if (!examDate) return showError('Imtihon sanasi kiritilmagan');
    const plan = buildPrepPlan({ topics: prep.topics, examDate, startDate: addDaysISO(1), slotsFor: (d) => freeSlotsFor(d).free.filter((f) => f.minutes >= 50) });
    if (!plan.length) return showError('Imtihongacha bo‘sh vaqt topilmadi yoki vaqt qolmagan.', 'Reja');
    setPreview(plan);
  };

  const savePlan = async () => {
    if (!preview) return;
    const ok = await confirmAction({
      title: 'Kalendarga saqlash',
      message: `${preview.length} ta o‘qish seansi Smart Planner kalendariga qo‘shiladi (15 daqiqa oldin eslatma bilan).${prep.planEventIds.length ? ' Oldingi reja seanslari o‘chiriladi.' : ''}`,
      confirmText: 'Saqlash',
    });
    if (!ok) return;
    const planner = usePlannerStore.getState();
    usePlannerStore.setState({ events: planner.events.filter((e) => !prep.planEventIds.includes(e.id)) });
    const ids = usePlannerStore.getState().addEvents(
      preview.map((x) => ({ title: `${prep.subject}: ${x.topic}`, date: x.date, start: x.start, end: x.end, note: 'Imtihonga tayyorgarlik', repeat: 'none', reminder: 15, source: 'ai' })),
    );
    updatePrep(prep.id, { planEventIds: ids });
    setPreview(null);
    showInfo('Saqlandi', 'Seanslar «Reja» bo‘limidagi kalendarda ko‘rinadi.');
  };

  const remove = async () => {
    if (!(await confirmAction({ title: 'Rejani o‘chirish', message: 'Tayyorgarlik rejasi va uning kalendardagi seanslari o‘chiriladi. Imtihon vazifasi qoladi.', confirmText: 'O‘chirish', destructive: true }))) return;
    usePlannerStore.setState((st) => ({ events: st.events.filter((e) => !prep.planEventIds.includes(e.id)) }));
    deletePrep(prep.id);
    closeScreen(router, '/oquv-markazi/imtihon');
  };

  const spinner = (text: string) => (
    <Card>
      <View style={s.row}>
        <ActivityIndicator color={colors.amber} />
        <Text style={s.text}>{text}</Text>
      </View>
      <Button title="To‘xtatish" icon="stop" variant="secondary" onPress={() => abort.current?.abort()} />
    </Card>
  );

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: prep.subject }} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={s.title}>{task?.title ?? `${prep.subject} imtihoni`}</Text>
          <Text style={s.muted}>
            {examDate ? `${formatShortDate(examDate)} · ${left! < 0 ? 'o‘tib ketgan' : left === 0 ? 'bugun' : `${left} kun qoldi`}` : 'Sana kiritilmagan'}
          </Text>
        </Card>

        {/* 1. Mavzular */}
        <SectionTitle>1. Mavzular</SectionTitle>
        {busy === 'topics' ? (
          spinner('AI mavzularni ajratyapti…')
        ) : (
          <Card>
            {prep.topics.length === 0 && <Text style={s.muted}>Imtihon mavzularini qo‘shing yoki AI materiallaringizdan ajratsin.</Text>}
            {prep.topics.map((t) => (
              <View key={t.name} style={{ gap: 4 }}>
                <View style={s.between}>
                  <Text style={[s.text, s.flex]} numberOfLines={2}>
                    {t.name}
                  </Text>
                  <Text style={[s.muted, { color: colors[toneForPercent(t.mastery)], fontWeight: '700' }]}>{t.mastery === null ? '—' : `${t.mastery}%`}</Text>
                  <Pressable onPress={() => updatePrep(prep.id, { topics: prep.topics.filter((x) => x.name !== t.name) })} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Mavzuni o‘chirish: ${t.name}`}>
                    <Ionicons name="close" size={18} color={colors.textMuted} />
                  </Pressable>
                </View>
                {t.mastery !== null && <ProgressBar percent={t.mastery} tone={toneForPercent(t.mastery)} />}
              </View>
            ))}
            <View style={s.row}>
              <TextInput value={newTopic} onChangeText={setNewTopic} onSubmitEditing={addTopic} placeholder="Mavzu qo‘shish…" placeholderTextColor={colors.textMuted + '99'} style={styles.input} accessibilityLabel="Yangi mavzu" />
              <Pressable onPress={addTopic} style={styles.add} accessibilityRole="button" accessibilityLabel="Mavzuni qo‘shish">
                <Ionicons name="add" size={22} color={colors.onAccent} />
              </Pressable>
            </View>
            <Button title="AI mavzularni taklif qilsin" icon="sparkles" variant="secondary" onPress={aiTopics} />
          </Card>
        )}

        {/* 2. Bilim darajasi */}
        <SectionTitle>2. Bilim darajasini tekshirish</SectionTitle>
        {busy === 'quiz' ? (
          spinner('AI diagnostika testini tuzyapti…')
        ) : (
          <Card>
            <Text style={s.muted}>
              Har mavzudan ~2 savol. Natija bo‘yicha har mavzuning bilim darajasi aniqlanadi.
              {untested.length && prep.topics.length ? ` Tekshirilmagan: ${untested.length} ta.` : ''}
            </Text>
            <Button title="Diagnostika testi" icon="pulse-outline" onPress={() => diagnose(false)} disabled={!prep.topics.length} />
          </Card>
        )}

        {/* 3. Zaif mavzular */}
        {weak.length > 0 && (
          <>
            <SectionTitle>3. Zaif mavzular</SectionTitle>
            <Notice icon="alert-circle-outline" tone="red">
              {weak.map((t) => `${t.name} (${t.mastery}%)`).join(', ')} — rejada bu mavzularga ko‘proq vaqt ajratiladi.
            </Notice>
            {busy === 'cards' ? (
              spinner('AI kartochkalar tuzyapti…')
            ) : (
              <View style={s.wrap}>
                <Button title="Kartochkalar" icon="albums-outline" variant="secondary" onPress={weakCards} style={s.flex} />
                <Button title="Qayta test" icon="refresh" variant="secondary" onPress={() => diagnose(true)} style={s.flex} />
              </View>
            )}
          </>
        )}

        {/* 4. Reja */}
        <SectionTitle>{weak.length ? '4' : '3'}. Shaxsiy reja</SectionTitle>
        <Card>
          <Text style={s.muted}>Reja telefonning o‘zida tuziladi: darslar va boshqa ishlaringiz orasidagi bo‘sh vaqtlarga 50 daqiqalik seanslar (kuniga ko‘pi bilan 2 ta), imtihondan oldingi kun — umumiy takrorlash.</Text>
          <Button title={planned.length ? 'Rejani yangilash' : 'Reja tuzish'} icon="calendar-outline" onPress={makePlan} disabled={!prep.topics.length || !examDate} />
        </Card>
        {preview && (
          <Card>
            <Text style={s.title}>Taklif: {preview.length} ta seans</Text>
            {preview.map((x, i) => (
              <Text key={i} style={s.text}>
                • {formatShortDate(x.date)} {x.start}–{x.end} — {x.topic}
              </Text>
            ))}
            <View style={s.wrap}>
              <Button title="Bekor qilish" variant="secondary" onPress={() => setPreview(null)} style={s.flex} />
              <Button title="Kalendarga saqlash" icon="checkmark" onPress={savePlan} style={s.flex} />
            </View>
          </Card>
        )}
        {!preview && planned.length > 0 && (
          <Card>
            <Text style={s.title}>Kalendardagi seanslar</Text>
            {planned.map((e) => (
              <Text key={e.id} style={[s.text, e.date < today && { color: colors.textMuted }]}>
                • {formatShortDate(e.date)} {e.start}–{e.end} — {e.title.replace(`${prep.subject}: `, '')}
              </Text>
            ))}
          </Card>
        )}

        <Button title="Rejani o‘chirish" icon="trash-outline" variant="danger" onPress={remove} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  input: { flex: 1, minHeight: 44, backgroundColor: colors.surfaceLight, borderRadius: radius.md, paddingHorizontal: spacing.md, color: colors.text, ...typography.callout },
  add: { width: 44, height: 44, borderRadius: radius.full, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
}));
