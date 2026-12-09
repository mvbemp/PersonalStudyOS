// UNIVERSITY HUB — semestrlar, semestr va umumiy GPA, kreditlar, fanlar (o'qituvchi, xona,
// natija, YN ga ruxsat, qoldirishlar chegarasi), yaqin imtihonlar. Baho va davomat — Akademik ekranida.
// HEMIS: rasmiy ochiq API tasdiqlanmagan — integratsiya qilinmagan (faqat qo'lda kiritish).

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { Card, Notice, ProgressBar, SectionTitle, Stat, toneForPercent, useBlockStyles } from '@/components/ui/Blocks';
import { useScheduleStore } from '@/features/schedule/store';
import { useStudyStore } from '@/features/study/store';
import { useAcademicStore } from '@/features/studyCenter/stores';
import { useScheduleSubjects } from '@/features/studyCenter/subjects';
import { daysBetween, formatShortDate, todayISO } from '@/lib/dates';
import { computeGpa, cumulativeGpa, earnedCredits, forSemester, policyPercent, subjectResults } from '@/lib/gpa';
import { haptics } from '@/lib/haptics';
import { normalize } from '@/lib/search';
import { MIN_TOUCH, makeStyles, radius, spacing, touchSlop, typography, useColors } from '@/theme';

export default function UniversityHub() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const a = useAcademicStore(
    useShallow((x) => ({ grades: x.grades, attendance: x.attendance, scale: x.scale, credits: x.credits, policy: x.policy, semId: x.activeSemesterId, semesters: x.semesters, setActive: x.setActiveSemester, addSemester: x.addSemester })),
  );
  const lessons = useScheduleStore((x) => x.lessons);
  const tasks = useStudyStore((x) => x.tasks);
  const subjects = useScheduleSubjects();
  const [newSem, setNewSem] = useState('');
  const [semError, setSemError] = useState<string | null>(null);
  const today = todayISO();

  const perSem = useMemo(
    () => a.semesters.map((sem) => ({ sem, results: subjectResults(sem.id === a.semId ? subjects : [], forSemester(a.grades, sem.id), forSemester(a.attendance, sem.id), a.scale, a.credits, a.policy) })),
    [a.semesters, a.semId, subjects, a.grades, a.attendance, a.scale, a.credits, a.policy],
  );
  const current = perSem.find((x) => x.sem.id === a.semId)?.results ?? [];
  const semGpa = computeGpa(current);
  const cumGpa = cumulativeGpa(perSem.map((x) => x.results));
  const credits = current.reduce((n, r) => n + r.credits, 0);
  const earned = earnedCredits(current, a.policy.passPercent);
  const exams = tasks.filter((t) => t.kind === 'imtihon' && !t.done && t.dueDate && t.dueDate >= today).sort((x, y) => x.dueDate!.localeCompare(y.dueDate!));

  const info = (subject: string) => {
    const ls = lessons.filter((l) => normalize(l.subject) === normalize(subject));
    return { teachers: [...new Set(ls.map((l) => l.teacher).filter(Boolean))], rooms: [...new Set(ls.map((l) => l.room).filter(Boolean))], perWeek: ls.length };
  };

  const createSemester = () => {
    const id = a.addSemester(newSem);
    if (!id) return setSemError(newSem.trim() ? 'Bunday semestr bor' : 'Semestr nomini yozing');
    haptics.success();
    setNewSem('');
    setSemError(null);
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sems}>
        {a.semesters.map((sem) => {
          const on = sem.id === a.semId;
          return (
            <Pressable hitSlop={touchSlop(36)} key={sem.id} onPress={() => a.setActive(sem.id)} style={[styles.sem, on && { backgroundColor: colors.blue, borderColor: colors.blue }]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`Semestr: ${sem.name}`}>
              <Text style={[styles.semText, on && { color: colors.onAccent }]}>{sem.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Card style={{ flexDirection: 'row' }}>
        <Stat value={semGpa === null ? '—' : semGpa.toFixed(2)} label="semestr GPA" tone="green" />
        <Stat value={cumGpa === null ? '—' : cumGpa.toFixed(2)} label={`umumiy / ${a.scale.maxPoints}`} tone="violet" />
        <Stat value={`${earned}/${credits}`} label="kredit o‘tildi" tone="blue" />
      </Card>
      <View style={s.wrap}>
        <LinkChip icon="create-outline" label="Baho va davomat" onPress={() => router.push('/oquv-markazi/akademik')} />
        <LinkChip icon="options-outline" label="Baholash qoidasi" onPress={() => router.push('/universitet/sozlama')} />
        <LinkChip icon="add-circle-outline" label="Baho qo‘shish" onPress={() => router.push('/oquv-markazi/baho')} />
      </View>
      {a.policy.mode === 'ulush' ? (
        <Text style={s.muted}>
          Qoida: {Object.entries(a.policy.shares).filter(([, v]) => v > 0).map(([k, v]) => `${k === 'joriy' ? 'JN' : k === 'oraliq' ? 'ON' : k === 'yakuniy' ? 'YN' : k === 'mustaqil' ? 'MT' : k} ${v}%`).join(' · ')} · o‘tish {a.policy.passPercent}%
        </Text>
      ) : null}

      <SectionTitle>Fanlar</SectionTitle>
      {current.length === 0 ? (
        <Notice icon="school-outline" tone="blue">
          Fanlar dars jadvalidan olinadi. Avval Reja → Jadval bo‘limida darslarni qo‘shing, so‘ng baholarni kiriting.
        </Notice>
      ) : (
        current.map((r) => {
          const i = info(r.subject);
          const grades = forSemester(a.grades, a.semId).filter((g) => g.subject === r.subject);
          const pol = a.policy.mode === 'ulush' ? policyPercent(grades, a.policy) : null;
          const absPct = r.attendance === null ? null : 100 - r.attendance;
          const failing = r.percent !== null && r.percent < a.policy.passPercent;
          return (
            <Card key={r.subject}>
              <View style={s.between}>
                <Text style={[s.title, s.flex]} numberOfLines={1}>
                  {r.subject}
                </Text>
                <Text style={[styles.grade, { color: colors[toneForPercent(r.percent)] }]}>{r.band ? r.band.label : '—'}</Text>
              </View>
              <ProgressBar percent={r.percent ?? 0} tone={toneForPercent(r.percent)} />
              <Text style={s.muted}>
                {r.percent === null ? 'Baho yo‘q' : `${r.percent}%${pol?.partial ? ' (taxminiy — hamma nazoratlar kiritilmagan)' : ''}`} · {r.credits} kredit · haftada {i.perWeek} dars
              </Text>
              {i.teachers.length || i.rooms.length ? <Text style={s.muted}>{[i.teachers.join(', '), i.rooms.length ? `xona: ${i.rooms.join(', ')}` : ''].filter(Boolean).join(' · ')}</Text> : null}
              {pol && Object.keys(pol.byType).length ? (
                <Text style={s.muted}>
                  {Object.entries(pol.byType)
                    .map(([k, v]) => `${k === 'joriy' ? 'JN' : k === 'oraliq' ? 'ON' : k === 'yakuniy' ? 'YN' : k === 'mustaqil' ? 'MT' : k}: ${v}%`)
                    .join(' · ')}
                </Text>
              ) : null}
              {pol?.admitted === false ? <Warn text={`YN ga kirish uchun kamida ${a.policy.admissionMin}% kerak (hozir ${pol.beforeFinal}%)`} /> : null}
              {absPct !== null && absPct >= a.policy.absenceLimit * 0.8 ? <Warn text={`Qoldirilgan darslar ${absPct}% — chegara ${a.policy.absenceLimit}%`} /> : null}
              {failing ? <Warn text={`O‘tish chegarasidan past (${a.policy.passPercent}%)`} /> : null}
            </Card>
          );
        })
      )}

      <SectionTitle>Imtihon sanalari</SectionTitle>
      <Card>
        {exams.length === 0 ? <Text style={s.muted}>Yaqin imtihon yo‘q</Text> : null}
        {exams.slice(0, 6).map((t) => (
          <Pressable key={t.id} onPress={() => router.push({ pathname: '/mening-oqishim/vazifa', params: { id: t.id } })} style={s.between} accessibilityRole="button" accessibilityLabel={`${t.title}, ${formatShortDate(t.dueDate!)}`}>
            <Text style={[s.text, s.flex]} numberOfLines={1}>
              {t.title}
            </Text>
            <Text style={s.muted}>
              {formatShortDate(t.dueDate!)} · {daysBetween(today, t.dueDate!)} kun
            </Text>
          </Pressable>
        ))}
      </Card>

      <SectionTitle>Yangi semestr</SectionTitle>
      <View style={s.row}>
        <TextInput value={newSem} onChangeText={setNewSem} onSubmitEditing={createSemester} placeholder="Masalan: 2026–2027, 1-semestr" placeholderTextColor={colors.textMuted} style={[styles.input, s.flex]} maxLength={40} accessibilityLabel="Yangi semestr nomi" />
        <Pressable onPress={createSemester} style={styles.add} accessibilityRole="button" accessibilityLabel="Semestr qo‘shish">
          <Ionicons name="add" size={22} color={colors.onAccent} />
        </Pressable>
      </View>
      {semError ? <Text style={s.error}>{semError}</Text> : null}
      <Text style={s.muted}>Yangi semestr qo‘shilganda u faol bo‘ladi; yangi baho va davomat shu semestrga yoziladi. Umumiy GPA barcha semestrlardan hisoblanadi.</Text>

      <Notice icon="information-circle-outline" tone="textMuted">
        HEMIS bilan avtomatik ulanish yo‘q: rasmiy va ruxsat etilgan ochiq API tasdiqlanmagan. Login va parolingizni ilovaga kiritmang.
      </Notice>
    </ScrollView>
  );
}

function Warn({ text }: { text: string }) {
  const s = useBlockStyles();
  const colors = useColors();
  return (
    <View style={s.row}>
      <Ionicons name="warning-outline" size={16} color={colors.amber} />
      <Text style={[s.muted, s.flex, { color: colors.amber }]}>{text}</Text>
    </View>
  );
}

function LinkChip({ icon, label, onPress }: { icon: 'create-outline' | 'options-outline' | 'add-circle-outline'; label: string; onPress: () => void }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable hitSlop={touchSlop(36)} onPress={onPress} style={styles.chip} accessibilityRole="button" accessibilityLabel={label}>
      <Ionicons name={icon} size={16} color={colors.blue} />
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  sems: { gap: spacing.sm },
  sem: { paddingHorizontal: 14, minHeight: 36, justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  semText: { ...typography.subhead, fontWeight: '600', color: colors.text },
  grade: { ...typography.headline },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 36, borderRadius: radius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipText: { ...typography.subhead, fontWeight: '600', color: colors.text },
  input: { ...typography.body, color: colors.text, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: MIN_TOUCH },
  add: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: radius.md, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
}));
