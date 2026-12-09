// YANGI YO'L XARITASI — forma, AI yoki shablon (AI'siz) bilan haftalik reja, ko'rib chiqish va saqlash.

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { DateField } from '@/components/form/DateField';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { Card, Notice, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { aiOutline } from '@/features/learningPath/ai';
import { buildTasks, MAX_DAYS, templateOutline, weekCount } from '@/features/learningPath/plan';
import { useLearningPathStore } from '@/features/learningPath/store';
import { PATH_LEVELS, type PathLevel, type PathWeek } from '@/features/learningPath/types';
import { addDaysISO, daysBetween } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { useColors } from '@/theme';

const MINUTES = [20, 30, 45, 60, 90].map((m) => ({ value: m, label: `${m} daq` }));
const DAYS = [5, 6, 7].map((d) => ({ value: d, label: `${d} kun` }));

export default function NewPathScreen() {
  const s = useBlockStyles();
  const colors = useColors();
  const router = useRouter();
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<PathLevel>('boshlangich');
  const [goal, setGoal] = useState('');
  const [deadline, setDeadline] = useState<string | null>(addDaysISO(28));
  const [minutes, setMinutes] = useState(45);
  const [days, setDays] = useState<5 | 6 | 7>(6);
  const [weeks, setWeeks] = useState<PathWeek[] | null>(null);
  const [source, setSource] = useState<'ai' | 'shablon'>('shablon');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = addDaysISO(1);

  const check = (): string | null => {
    if (topic.trim().length < 2) return 'Nimani o‘rganmoqchisiz — mavzuni yozing';
    if (!deadline || deadline <= start) return 'Muddat kamida ertadan keyin bo‘lsin';
    if (daysBetween(start, deadline) > MAX_DAYS) return 'Muddat ko‘pi bilan 6 oy';
    return null;
  };

  const build = async (withAi: boolean) => {
    const err = check();
    if (err) return setError(err);
    setError(null);
    const n = weekCount(start, deadline!);
    if (!withAi) {
      setWeeks(templateOutline(topic, level, n));
      setSource('shablon');
      return;
    }
    setBusy(true);
    const r = await aiOutline({ topic: topic.trim(), level, goal: goal.trim(), weeks: n, minutesPerDay: minutes, daysPerWeek: days });
    setBusy(false);
    if (r.ok) {
      setWeeks(r.weeks);
      setSource('ai');
      haptics.success();
    } else setError(r.error);
  };

  const save = () => {
    if (!weeks || !deadline) return;
    const id = useLearningPathStore.getState().addPath({
      topic: topic.trim().slice(0, 80),
      level,
      goal: goal.trim().slice(0, 200),
      startDate: start,
      deadline,
      minutesPerDay: minutes,
      daysPerWeek: days,
      weeks,
      tasks: buildTasks(weeks, start, deadline, minutes, days),
      source,
    });
    haptics.success();
    router.replace({ pathname: '/yol-xaritasi/reja', params: { id } });
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <TextField label="Nimani o‘rganmoqchisiz?" value={topic} onChangeText={setTopic} placeholder="Masalan: Python dasturlash, IELTS Writing" maxLength={80} />
      <FieldLabel>Hozirgi darajangiz</FieldLabel>
      <ChipSelect options={PATH_LEVELS} value={level} onChange={setLevel} />
      <TextField label="Yakuniy maqsad" optional value={goal} onChangeText={setGoal} placeholder="Masalan: oddiy veb-ilova yozish, IELTS 7.0" maxLength={200} />
      <DateField
        label="Muddat"
        value={deadline}
        onChange={setDeadline}
        quickOptions={[
          { label: '2 hafta', value: addDaysISO(14) },
          { label: '1 oy', value: addDaysISO(28) },
          { label: '2 oy', value: addDaysISO(56) },
          { label: '3 oy', value: addDaysISO(84) },
        ]}
      />
      <FieldLabel>Kuniga qancha vaqt</FieldLabel>
      <ChipSelect options={MINUTES} value={minutes} onChange={setMinutes} />
      <FieldLabel>Haftada necha kun</FieldLabel>
      <ChipSelect options={DAYS} value={days} onChange={(v) => setDays(v as 5 | 6 | 7)} />

      {error ? <Text style={s.error}>{error}</Text> : null}
      {busy ? (
        <View style={s.row}>
          <ActivityIndicator color={colors.violet} />
          <Text style={s.muted}>AI reja tuzmoqda…</Text>
        </View>
      ) : (
        <View style={s.row}>
          <View style={s.flex}>
            <Button title="AI bilan tuzish" icon="sparkles-outline" onPress={() => build(true)} />
          </View>
          <View style={s.flex}>
            <Button title="AI’siz (shablon)" variant="secondary" icon="list-outline" onPress={() => build(false)} />
          </View>
        </View>
      )}
      <Text style={s.muted}>AI’ga faqat mavzu, daraja, maqsad va muddat yuboriladi.</Text>

      {weeks ? (
        <>
          <SectionTitle>{weeks.length} haftalik reja {source === 'ai' ? '(AI)' : '(shablon)'}</SectionTitle>
          {source === 'shablon' ? <Notice tone="blue">Shablon — umumiy bosqichlar. Mavzularni aniqroq qilish uchun «AI bilan tuzish»ni sinang.</Notice> : null}
          {weeks.map((w) => (
            <Card key={w.index}>
              <Text style={s.title}>
                {w.index}-hafta · {w.title}
              </Text>
              {w.goal ? <Text style={s.muted}>{w.goal}</Text> : null}
              {w.topics.map((t) => (
                <Text key={t} style={s.text}>
                  • {t}
                </Text>
              ))}
            </Card>
          ))}
          <Button title="Saqlash va boshlash" icon="checkmark" onPress={save} />
        </>
      ) : null}
    </ScrollView>
  );
}
