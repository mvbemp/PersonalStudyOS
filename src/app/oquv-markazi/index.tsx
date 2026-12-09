// AI O'QUV MARKAZI — bosh sahifa: modullar, bugungi takrorlash, GPA, davomat, yaqin imtihonlar.

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/modules';
import { Card, IconBadge, ProgressBar, SectionTitle, Stat, toneForPercent, useStudyStyles } from '@/features/studyCenter/components/ui';
import { deckProgress, topicStats, weakTopics } from '@/features/studyCenter/stats';
import { useAcademicStore, useCardsStore, useExamPrepStore, useQuizStore, useStudyDocsStore } from '@/features/studyCenter/stores';
import { useScheduleSubjects } from '@/features/studyCenter/subjects';
import { useStudyStore } from '@/features/study/store';
import { attendanceRate, computeGpa, forSemester, subjectResults } from '@/lib/gpa';
import { daysBetween, formatShortDate, todayISO } from '@/lib/dates';
import { makeStyles, radius, spacing, typography, useColors, type Tone } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

export default function StudyCenterScreen() {
  const s = useStudyStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const today = todayISO();

  const docs = useStudyDocsStore((x) => x.docs);
  const cards = useCardsStore((x) => x.cards);
  const { quizzes, attempts } = useQuizStore(useShallow((s) => ({ quizzes: s.quizzes, attempts: s.attempts })));
  const { grades, attendance, scale, credits, policy, semId } = useAcademicStore(
    useShallow((s) => ({ grades: s.grades, attendance: s.attendance, scale: s.scale, credits: s.credits, policy: s.policy, semId: s.activeSemesterId })),
  );
  const preps = useExamPrepStore((x) => x.preps);
  const tasks = useStudyStore((x) => x.tasks);
  const subjects = useScheduleSubjects();

  const progress = useMemo(() => deckProgress(cards, today), [cards, today]);
  const gpa = useMemo(
    () => computeGpa(subjectResults(subjects, forSemester(grades, semId), forSemester(attendance, semId), scale, credits, policy)),
    [subjects, grades, attendance, scale, credits, policy, semId],
  );
  const att = attendanceRate(attendance);
  const weak = useMemo(() => weakTopics(topicStats(quizzes, attempts)).slice(0, 3), [quizzes, attempts]);
  const exams = useMemo(
    () =>
      tasks
        .filter((t) => t.kind === 'imtihon' && !t.done && t.dueDate && t.dueDate >= today)
        .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))
        .slice(0, 3),
    [tasks, today],
  );

  const modules: { icon: IconName; tone: Tone; title: string; subtitle: string; route: Parameters<typeof router.push>[0] }[] = [
    { icon: 'document-text-outline', tone: 'blue', title: 'PDF va hujjatlar', subtitle: `${docs.length} ta hujjat · tushuntirish, konspekt, savol-javob`, route: '/oquv-markazi/hujjatlar' },
    { icon: 'checkbox-outline', tone: 'violet', title: 'AI Test', subtitle: `${quizzes.length} ta test · ${attempts.length} ta urinish`, route: '/oquv-markazi/testlar' },
    { icon: 'albums-outline', tone: 'cyan', title: 'Kartochkalar', subtitle: `${cards.length} ta · ${progress.percent}% o‘zlashtirilgan`, route: '/oquv-markazi/kartochkalar' },
    { icon: 'flag-outline', tone: 'amber', title: 'Imtihonga tayyorgarlik', subtitle: `${preps.length} ta reja · zaif mavzular va bilim darajasi`, route: '/oquv-markazi/imtihon' },
    { icon: 'school-outline', tone: 'green', title: 'Akademik statistika', subtitle: 'Baholar, GPA, davomat, fanlar', route: '/oquv-markazi/akademik' },
    { icon: 'scan-outline', tone: 'cyan', title: 'Aqlli skaner', subtitle: 'Darslik, masala, qo‘lyozma → PDF, yechim, tushuntirish, tarjima', route: '/skaner' },
    { icon: 'mic-outline', tone: 'red', title: 'Ma’ruza yozuvchisi', subtitle: 'Yozib olish → matn, konspekt, test, kartochka', route: '/maruza' },
    { icon: 'business-outline', tone: 'violet', title: 'University Hub', subtitle: 'Semestrlar, umumiy GPA, kreditlar, JN/ON/YN qoidasi', route: '/universitet' },
    { icon: 'map-outline', tone: 'pink', title: 'O‘quv yo‘l xaritasi', subtitle: 'Istalgan mavzu: haftalik reja, kunlik vazifalar, nazorat', route: '/yol-xaritasi' },
  ];

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <LinearGradient colors={[colors.blue, colors.violet]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Text style={styles.heroTitle}>AI O‘quv markazi</Text>
        <Text style={styles.heroText}>Hujjatni yuklang — AI tushuntiradi, konspekt, test va kartochkalar tuzadi.</Text>
      </LinearGradient>

      <Card style={styles.statsCard}>
        <Stat value={String(progress.due)} label="bugun takrorlash" tone="cyan" />
        <Stat value={gpa === null ? '—' : gpa.toFixed(2)} label={`GPA (${scale.maxPoints} lik)`} tone="green" />
        <Stat value={att === null ? '—' : `${att}%`} label="davomat" tone={toneForPercent(att)} />
      </Card>

      {progress.due > 0 && (
        <Card onPress={() => router.push('/oquv-markazi/takrorlash')} label={`${progress.due} ta kartochkani takrorlash`} style={styles.reviewCard}>
          <View style={s.row}>
            <Ionicons name="repeat" size={22} color={colors.cyan} />
            <Text style={[s.title, s.flex]}>{progress.due} ta kartochkani takrorlash vaqti keldi</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </View>
        </Card>
      )}

      <SectionTitle>Modullar</SectionTitle>
      {modules.map((m) => (
        <Card key={m.title} onPress={() => router.push(m.route)} label={m.title}>
          <View style={s.row}>
            <IconBadge icon={m.icon} tone={m.tone} />
            <View style={s.flex}>
              <Text style={s.title}>{m.title}</Text>
              <Text style={s.muted} numberOfLines={2}>
                {m.subtitle}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </View>
        </Card>
      ))}

      {exams.length > 0 && (
        <>
          <SectionTitle>Yaqin imtihonlar</SectionTitle>
          {exams.map((t) => {
            const prep = preps.find((p) => p.taskId === t.id);
            const checked = prep?.topics.filter((x) => x.mastery !== null) ?? [];
            const avg = checked.length ? Math.round(checked.reduce((n, x) => n + x.mastery!, 0) / checked.length) : null;
            return (
              <Card
                key={t.id}
                onPress={() => router.push(prep ? { pathname: '/oquv-markazi/tayyorgarlik', params: { id: prep.id } } : { pathname: '/oquv-markazi/imtihon', params: { task: t.id } })}
                label={`Imtihon: ${t.title}`}
              >
                <View style={s.between}>
                  <Text style={[s.title, s.flex]} numberOfLines={1}>
                    {t.title}
                  </Text>
                  <Text style={styles.days}>{daysBetween(today, t.dueDate!) === 0 ? 'Bugun' : `${daysBetween(today, t.dueDate!)} kun`}</Text>
                </View>
                <Text style={s.muted}>
                  {formatShortDate(t.dueDate!)} · {prep ? (avg === null ? 'Bilim darajasi tekshirilmagan' : `Bilim darajasi: ${avg}%`) : 'Tayyorgarlik rejasi yo‘q — tuzish'}
                </Text>
                {avg !== null && <ProgressBar percent={avg} tone={toneForPercent(avg)} />}
              </Card>
            );
          })}
        </>
      )}

      {weak.length > 0 && (
        <>
          <SectionTitle>Zaif mavzular (testlar bo‘yicha)</SectionTitle>
          <Card>
            {weak.map((w) => (
              <View key={w.topic} style={s.between}>
                <Text style={[s.text, s.flex]} numberOfLines={1}>
                  {w.topic}
                </Text>
                <Text style={[s.muted, { color: colors.red }]}>{w.percent}%</Text>
              </View>
            ))}
          </Card>
        </>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  hero: { borderRadius: radius.lg, padding: spacing.lg, gap: 6 },
  heroTitle: { ...typography.title2, color: colors.onAccent },
  heroText: { ...typography.subhead, color: colors.onAccentMuted, lineHeight: 20 },
  statsCard: { flexDirection: 'row', paddingVertical: spacing.sm },
  reviewCard: { borderColor: colors.cyan + '66' },
  days: { ...typography.footnote, fontWeight: '700', color: colors.amber },
}));
