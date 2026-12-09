// TEST YECHISH — savollar birma-bir, oxirida natija, mavzular va xatolar tushuntirishi.
// Diagnostika testi bo'lsa — natija imtihonga tayyorgarlik rejasidagi mavzular darajasiga yoziladi.

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { Card, ProgressBar, SectionTitle, Stat, toneForPercent, useStudyStyles } from '@/features/studyCenter/components/ui';
import { masteryFromAttempt } from '@/features/studyCenter/stats';
import { useCardsStore, useExamPrepStore, useQuizStore } from '@/features/studyCenter/stores';
import { confirmAction } from '@/lib/confirm';
import { showInfo } from '@/lib/dialog';
import { closeScreen } from '@/lib/navigation';
import { makeStyles, radius, spacing, touchSlop, typography, useColors } from '@/theme';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function QuizScreen() {
  const s = useStudyStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const quiz = useQuizStore((x) => x.quizzes.find((q) => q.id === id));
  const addAttempt = useQuizStore((x) => x.addAttempt);
  const deleteQuiz = useQuizStore((x) => x.deleteQuiz);
  const [answers, setAnswers] = useState<(number | null)[]>(() => quiz?.questions.map(() => null) ?? []);
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);

  const result = useMemo(() => {
    if (!quiz || !finished) return null;
    const correct = quiz.questions.filter((q, i) => answers[i] === q.correct).length;
    const topics = new Map<string, { ok: number; total: number }>();
    quiz.questions.forEach((q, i) => {
      const t = topics.get(q.topic) ?? { ok: 0, total: 0 };
      t.total++;
      if (answers[i] === q.correct) t.ok++;
      topics.set(q.topic, t);
    });
    return { correct, percent: Math.round((correct / quiz.questions.length) * 100), topics: [...topics.entries()].map(([topic, v]) => ({ topic, ...v, percent: Math.round((v.ok / v.total) * 100) })).sort((a, b) => a.percent - b.percent) };
  }, [quiz, finished, answers]);

  if (!quiz) return <Text style={[s.muted, { padding: spacing.lg }]}>Test topilmadi.</Text>;
  const q = quiz.questions[index];
  const total = quiz.questions.length;

  const finish = async () => {
    const unanswered = answers.filter((a) => a === null).length;
    if (unanswered && !(await confirmAction({ title: 'Testni yakunlash', message: `${unanswered} ta savolga javob berilmagan. Yakunlaysizmi?`, confirmText: 'Yakunlash' }))) return;
    const correct = quiz.questions.filter((x, i) => answers[i] === x.correct).length;
    addAttempt({ quizId: quiz.id, subject: quiz.subject, answers, correct, total });
    if (quiz.purpose === 'diagnostika' && quiz.examPrepId) {
      const prep = useExamPrepStore.getState().preps.find((p) => p.id === quiz.examPrepId);
      if (prep) useExamPrepStore.getState().updatePrep(prep.id, { topics: masteryFromAttempt(quiz, answers, prep.topics) });
    }
    setFinished(true);
  };

  const retry = () => {
    setAnswers(quiz.questions.map(() => null));
    setIndex(0);
    setFinished(false);
  };

  // Xato javoblardan kartochkalar — AI'siz, darhol
  const cardsFromMistakes = () => {
    const wrong = quiz.questions.filter((x, i) => answers[i] !== x.correct);
    if (!wrong.length) return;
    useCardsStore.getState().addDeck(
      { title: `${quiz.title} — xatolar`, subject: quiz.subject, material: quiz.material },
      wrong.map((x) => ({ front: x.question, back: `${x.options[x.correct]}\n\n${x.explanation}`, topic: x.topic, page: x.page })),
    );
    showInfo('Kartochkalar yaratildi', `${wrong.length} ta kartochka «Kartochkalar» bo‘limiga qo‘shildi — takrorlash tizimi ularni eslatib turadi.`);
  };

  const remove = async () => {
    if (!(await confirmAction({ title: 'Testni o‘chirish', message: 'Test va uning natijalari o‘chiriladi.', confirmText: 'O‘chirish', destructive: true }))) return;
    deleteQuiz(quiz.id);
    closeScreen(router, '/oquv-markazi/testlar');
  };

  if (finished && result) {
    return (
      <ScrollView style={s.container} contentContainerStyle={s.content}>
        <Stack.Screen options={{ title: 'Natija' }} />
        <Card style={{ flexDirection: 'row' }}>
          <Stat value={`${result.percent}%`} label="natija" tone={toneForPercent(result.percent)} />
          <Stat value={`${result.correct}/${total}`} label="to‘g‘ri" tone="green" />
          <Stat value={String(total - result.correct)} label="xato" tone="red" />
        </Card>
        {quiz.purpose === 'diagnostika' && (
          <Button title="Tayyorgarlik rejasiga qaytish" icon="flag-outline" onPress={() => router.replace({ pathname: '/oquv-markazi/tayyorgarlik', params: { id: quiz.examPrepId! } })} />
        )}
        <SectionTitle>Mavzular</SectionTitle>
        <Card>
          {result.topics.map((t) => (
            <View key={t.topic} style={{ gap: 4 }}>
              <View style={s.between}>
                <Text style={[s.text, s.flex]}>{t.topic}</Text>
                <Text style={s.muted}>
                  {t.ok}/{t.total}
                </Text>
              </View>
              <ProgressBar percent={t.percent} tone={toneForPercent(t.percent)} />
            </View>
          ))}
        </Card>

        {result.correct < total && (
          <>
            <SectionTitle>Xatolar tahlili</SectionTitle>
            {quiz.questions.map((x, i) =>
              answers[i] === x.correct ? null : (
                <Card key={x.id}>
                  <Text style={s.title}>
                    {i + 1}. {x.question}
                  </Text>
                  {answers[i] !== null && (
                    <Text style={[s.text, { color: colors.red }]}>
                      ✗ Sizning javobingiz: {LETTERS[answers[i]!]}) {x.options[answers[i]!]}
                    </Text>
                  )}
                  <Text style={[s.text, { color: colors.green }]}>
                    ✓ To‘g‘ri javob: {LETTERS[x.correct]}) {x.options[x.correct]}
                  </Text>
                  <Text style={s.muted}>
                    {x.explanation}
                    {x.page ? `  (manba: #${x.page})` : ''}
                  </Text>
                </Card>
              ),
            )}
            <Button title="Xatolardan kartochka yaratish" icon="albums-outline" variant="secondary" onPress={cardsFromMistakes} />
          </>
        )}
        <View style={s.wrap}>
          <Button title="Qayta yechish" icon="refresh" variant="secondary" onPress={retry} style={s.flex} />
          <Button title="Yangi test" icon="add" onPress={() => router.replace('/oquv-markazi/test-yaratish')} style={s.flex} />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Stack.Screen options={{ title: quiz.title }} />
      <View style={s.between}>
        <Text style={s.muted}>
          {index + 1} / {total} · {q.topic}
        </Text>
        <Text style={s.muted}>{answers.filter((a) => a !== null).length} javob</Text>
      </View>
      <ProgressBar percent={((index + 1) / total) * 100} tone="violet" />
      <Card>
        <Text style={styles.question}>{q.question}</Text>
      </Card>
      {q.options.map((opt, i) => {
        const selected = answers[index] === i;
        return (
          <Pressable
            hitSlop={touchSlop(30, 30)}
            key={i}
            onPress={() => setAnswers((a) => a.map((x, j) => (j === index ? i : x)))}
            style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && { opacity: 0.8 }]}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`${LETTERS[i]}) ${opt}`}
          >
            <View style={[styles.letter, selected && { backgroundColor: colors.violet }]}>
              <Text style={[styles.letterText, selected && { color: colors.onAccent }]}>{LETTERS[i]}</Text>
            </View>
            <Text style={[s.text, s.flex]}>{opt}</Text>
          </Pressable>
        );
      })}
      <View style={s.wrap}>
        <Button title="Oldingi" icon="chevron-back" variant="secondary" onPress={() => setIndex((i) => i - 1)} disabled={index === 0} style={s.flex} />
        {index < total - 1 ? (
          <Button title="Keyingi" icon="chevron-forward" onPress={() => setIndex((i) => i + 1)} style={s.flex} />
        ) : (
          <Button title="Yakunlash" icon="checkmark-done" onPress={finish} style={s.flex} />
        )}
      </View>
      <Pressable onPress={remove} style={[s.row, { alignSelf: 'center', marginTop: spacing.lg }]} accessibilityRole="button">
        <Ionicons name="trash-outline" size={14} color={colors.red} />
        <Text style={[s.muted, { color: colors.red }]}>Testni o‘chirish</Text>
      </Pressable>
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  question: { ...typography.headline, color: colors.text, lineHeight: 24 },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, minHeight: 56, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  optionSelected: { borderColor: colors.violet, backgroundColor: colors.violet + '14' },
  letter: { width: 30, height: 30, borderRadius: radius.full, backgroundColor: colors.surfaceLight, alignItems: 'center', justifyContent: 'center' },
  letterText: { ...typography.footnote, fontWeight: '800', color: colors.text },
}));
