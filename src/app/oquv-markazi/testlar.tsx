// AI TESTLAR — yaratilgan testlar, eng yaxshi natija, mavzular bo'yicha statistika.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card, ProgressBar, SectionTitle, toneForPercent, useStudyStyles } from '@/features/studyCenter/components/ui';
import { topicStats } from '@/features/studyCenter/stats';
import { useQuizStore } from '@/features/studyCenter/stores';
import { DIFFICULTIES } from '@/features/studyCenter/types';
import { formatRelativeDate, toISODate } from '@/lib/dates';
import { useColors } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

export default function QuizzesScreen() {
  const s = useStudyStyles();
  const colors = useColors();
  const router = useRouter();
  const { quizzes, attempts } = useQuizStore(useShallow((s) => ({ quizzes: s.quizzes, attempts: s.attempts })));
  const stats = useMemo(() => topicStats(quizzes, attempts), [quizzes, attempts]);

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Button title="Yangi test" icon="add" onPress={() => router.push('/oquv-markazi/test-yaratish')} />

      {stats.length > 0 && (
        <>
          <SectionTitle>Mavzular bo‘yicha natija</SectionTitle>
          <Card>
            {stats.slice(0, 8).map((t) => (
              <View key={t.topic} style={{ gap: 4 }}>
                <View style={s.between}>
                  <Text style={[s.text, s.flex]} numberOfLines={1}>
                    {t.topic}
                  </Text>
                  <Text style={s.muted}>
                    {t.correct}/{t.total} · {t.percent}%
                  </Text>
                </View>
                <ProgressBar percent={t.percent} tone={toneForPercent(t.percent)} />
              </View>
            ))}
          </Card>
        </>
      )}

      <SectionTitle>Testlar</SectionTitle>
      {quizzes.length === 0 ? (
        <EmptyState icon="checkbox-outline" title="Hali test yo‘q" text="Hujjat, konspekt yoki fan bo‘yicha 5–30 savollik test yarating." />
      ) : (
        quizzes.map((q) => {
          const mine = attempts.filter((a) => a.quizId === q.id);
          const best = mine.length ? Math.max(...mine.map((a) => Math.round((a.correct / a.total) * 100))) : null;
          return (
            <Card key={q.id} onPress={() => router.push({ pathname: '/oquv-markazi/test', params: { id: q.id } })} label={`Test: ${q.title}`}>
              <View style={s.row}>
                <View style={s.flex}>
                  <Text style={s.title} numberOfLines={1}>
                    {q.purpose === 'diagnostika' ? '🎯 ' : ''}
                    {q.title}
                  </Text>
                  <Text style={s.muted}>
                    {[q.subject, `${q.questions.length} savol`, DIFFICULTIES.find((d) => d.value === q.difficulty)?.label, formatRelativeDate(toISODate(new Date(q.createdAt)))].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                {best !== null ? <Text style={[s.title, { color: colors[toneForPercent(best)] }]}>{best}%</Text> : <Ionicons name="play-circle-outline" size={24} color={colors.violet} />}
              </View>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}
