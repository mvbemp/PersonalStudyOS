// KUNLIK HISOBOT — ertalab: bugungi kun ko'rinishi; kechqurun: kun yakuni va ertangi reja.
// Hammasi telefonda hisoblanadi (AI'siz ham to'liq). «AI tavsiyasi» — ixtiyoriy, bosilganda.

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { TimeField } from '@/components/form/TimeField';
import { Button } from '@/components/ui/Button';
import { Card, Notice, ProgressBar, SectionTitle, Stat, toneForPercent, useBlockStyles } from '@/components/ui/Blocks';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { IconName } from '@/constants/modules';
import { aiBriefing, type AiBriefing } from '@/features/briefing/aiBriefing';
import { buildEvening, buildMorning } from '@/features/briefing/build';
import { useBriefingData } from '@/features/briefing/useBriefingData';
import { useFinanceStore } from '@/features/finance/store';
import { useProductivityStore } from '@/features/productivity/store';
import { useSettingsStore } from '@/features/settings/store';
import { formatShortDate } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { makeStyles, radius, spacing, typography, useColors } from '@/theme';

type Kind = 'ertalab' | 'kechqurun';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'ertalab', label: '☀️ Ertalab' },
  { value: 'kechqurun', label: '🌙 Kechqurun' },
];

const hm = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} soat${m % 60 ? ` ${m % 60} daq` : ''}` : `${m} daq`);

export default function BriefingScreen() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ tur?: string }>();
  const [kind, setKind] = useState<Kind>(params.tur === 'kechqurun' || params.tur === 'ertalab' ? params.tur : new Date().getHours() >= 16 ? 'kechqurun' : 'ertalab');
  const data = useBriefingData();
  const { prefs, setPrefs } = useProductivityStore(useShallow((x) => ({ prefs: x.briefing, setPrefs: x.setBriefing })));
  const financeConsent = useFinanceStore((x) => x.aiConsent);
  const remindersOn = useSettingsStore((x) => x.reminders.enabled);
  const [ai, setAi] = useState<Partial<Record<Kind, AiBriefing>>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  const now = useMemo(() => new Date(), []);
  const morning = useMemo(() => buildMorning(data, now, prefs.includeFinance), [data, now, prefs.includeFinance]);
  const evening = useMemo(() => buildEvening(data, now, prefs.includeFinance), [data, now, prefs.includeFinance]);

  const askAi = async () => {
    abort.current?.abort();
    abort.current = new AbortController();
    setLoading(true);
    setError(null);
    // Moliya qismi AI’ga faqat moliya ruxsati bo'lsa ketadi
    const report = kind === 'ertalab' ? { ...morning, finance: financeConsent ? morning.finance : null } : { ...evening, expenses: financeConsent ? evening.expenses : null };
    const r = await aiBriefing(kind, report, abort.current.signal);
    setLoading(false);
    if (r.ok) {
      haptics.success();
      setAi((a) => ({ ...a, [kind]: r.data }));
    } else setError(r.error);
  };

  const aiData = ai[kind];

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <SegmentedControl options={KINDS} value={kind} onChange={setKind} accessibilityLabel="Hisobot turi" />

      {kind === 'ertalab' ? (
        <>
          <Card style={{ flexDirection: 'row' }}>
            <Stat value={String(morning.lessons.length)} label="dars" tone="cyan" />
            <Stat value={String(morning.dueToday.length)} label="bugungi vazifa" tone="blue" />
            <Stat value={morning.freeMinutes ? hm(morning.freeMinutes) : '—'} label="bo‘sh vaqt" tone="green" />
          </Card>

          {morning.nextLesson ? (
            <Notice icon="time-outline" tone="cyan">
              Keyingi dars: {morning.nextLesson.lesson.subject} — {morning.nextLesson.lesson.start} ({hm(morning.nextLesson.inMinutes)}dan keyin)
              {morning.nextLesson.lesson.room ? `, ${morning.nextLesson.lesson.room}-xona` : ''}
            </Notice>
          ) : null}

          <SectionTitle>Darslar</SectionTitle>
          <Card>
            {morning.lessons.length === 0 ? <Text style={s.muted}>Bugun dars yo‘q</Text> : morning.lessons.map((l) => <Line key={l.id} icon="calendar-outline" text={`${l.start}–${l.end}  ${l.subject}`} sub={l.room} />)}
          </Card>

          <SectionTitle>Vazifalar</SectionTitle>
          <Card>
            {morning.overdue.map((t) => (
              <Line key={t.id} icon="alert-circle-outline" tone="red" text={t.title} sub={`muddati o‘tgan · ${formatShortDate(t.dueDate!)}`} />
            ))}
            {morning.dueToday.map((t) => (
              <Line key={t.id} icon="checkbox-outline" text={t.title} sub={t.subject} />
            ))}
            {morning.overdue.length + morning.dueToday.length === 0 ? <Text style={s.muted}>Bugunga muddatli vazifa yo‘q</Text> : null}
          </Card>

          {morning.exams.length ? (
            <>
              <SectionTitle>Yaqin imtihonlar</SectionTitle>
              <Card>
                {morning.exams.map((e) => (
                  <Line key={e.task.id} icon="school-outline" tone={e.days <= 3 ? 'red' : 'amber'} text={e.task.title} sub={e.days === 0 ? 'bugun' : `${e.days} kun qoldi`} />
                ))}
              </Card>
            </>
          ) : null}

          <SectionTitle>Bo‘sh vaqtlar</SectionTitle>
          <Card>
            {morning.freeSlots.length === 0 ? (
              <Text style={s.muted}>Bugun bo‘sh vaqt qolmagan</Text>
            ) : (
              <View style={s.wrap}>
                {morning.freeSlots.map((f) => (
                  <View key={f.start} style={styles.chip}>
                    <Text style={styles.chipText}>
                      {f.start}–{f.end}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </Card>

          {morning.goals.length || morning.habits.length ? (
            <>
              <SectionTitle right={<LinkText label="Ochish" onPress={() => router.push('/samaradorlik')} />}>Maqsad va odatlar</SectionTitle>
              <Card>
                {morning.goals.map((g) => (
                  <Line key={g.id} icon="flag-outline" tone="violet" text={g.title} sub={g.scope === 'kun' ? 'bugun' : 'shu hafta'} />
                ))}
                {morning.habits.map((h) => (
                  <Line key={h.habit.id} icon={h.done ? 'checkmark-circle' : h.habit.icon} tone={h.done ? 'green' : h.habit.tone} text={h.habit.title} sub={h.done ? 'bajarildi' : undefined} />
                ))}
              </Card>
            </>
          ) : null}

          {morning.finance ? (
            <>
              <SectionTitle>Moliya</SectionTitle>
              <Card style={{ flexDirection: 'row' }}>
                <Stat value={formatMoney(morning.finance.spentToday)} label="bugun" tone="amber" />
                <Stat value={morning.finance.monthLeft === null ? formatMoney(morning.finance.monthSpent) : formatMoney(morning.finance.monthLeft)} label={morning.finance.monthLeft === null ? 'oyda sarflandi' : 'byudjetdan qoldi'} tone={morning.finance.monthLeft !== null && morning.finance.monthLeft < 0 ? 'red' : 'green'} />
              </Card>
            </>
          ) : null}

          <Tips tips={morning.tips} />
        </>
      ) : (
        <>
          <Card>
            <View style={s.between}>
              <Text style={s.title}>Kun ko‘rsatkichi</Text>
              <Text style={[styles.score, { color: colors[toneForPercent(evening.score)] }]}>{evening.score}/100</Text>
            </View>
            <ProgressBar percent={evening.score} tone={toneForPercent(evening.score)} />
            <Text style={s.muted}>Vazifalar, o‘qish vaqti (2 soat = to‘liq), odatlar va kunlik maqsadlardan hisoblanadi</Text>
          </Card>
          <Card style={{ flexDirection: 'row' }}>
            <Stat value={String(evening.completed.length)} label="bajarildi" tone="green" />
            <Stat value={evening.focusMinutes ? hm(evening.focusMinutes) : '0'} label="o‘qildi" tone="blue" />
            <Stat value={evening.habits.total ? `${evening.habits.done}/${evening.habits.total}` : '—'} label="odatlar" tone="violet" />
          </Card>

          <SectionTitle>Bugun</SectionTitle>
          <Card>
            {evening.completed.map((t) => (
              <Line key={t.id} icon="checkmark-circle" tone="green" text={t.title} />
            ))}
            {evening.missed.map((t) => (
              <Line key={t.id} icon="close-circle-outline" tone="red" text={t.title} sub="bajarilmadi" />
            ))}
            {evening.completed.length + evening.missed.length === 0 ? <Text style={s.muted}>Bugun belgilangan vazifa yo‘q</Text> : null}
            {evening.goals.total ? <Text style={s.muted}>Kunlik maqsadlar: {evening.goals.done}/{evening.goals.total}</Text> : null}
            {evening.expenses !== null ? <Text style={s.muted}>Bugungi xarajat: {formatMoney(evening.expenses)}</Text> : null}
          </Card>

          <SectionTitle>Ertaga</SectionTitle>
          <Card>
            <Line icon="calendar-outline" text={evening.tomorrow.lessons ? `${evening.tomorrow.lessons} ta dars, birinchisi ${evening.tomorrow.firstLesson} da` : 'Ertaga dars yo‘q'} />
            {evening.tomorrow.dueTasks.map((t) => (
              <Line key={t.id} icon="checkbox-outline" text={t.title} sub="ertaga muddati" />
            ))}
            {evening.tomorrow.exams.map((t) => (
              <Line key={t.id} icon="school-outline" tone="red" text={t.title} sub={`imtihon · ${formatShortDate(t.dueDate!)}`} />
            ))}
          </Card>

          <Tips tips={evening.tips} />
        </>
      )}

      {/* AI tavsiyasi */}
      <SectionTitle>AI tavsiyasi</SectionTitle>
      {aiData ? (
        <Card>
          <Text style={s.text}>{aiData.summary}</Text>
          {aiData.plan.map((p) => (
            <Line key={`${p.time}${p.title}`} icon="time-outline" tone="violet" text={`${p.time}  ${p.title}`} />
          ))}
          {aiData.tips.map((t) => (
            <Line key={t} icon="bulb-outline" tone="amber" text={t} />
          ))}
          <Text style={s.muted}>AI taklifi — tekshirib, o‘zingizga moslang.</Text>
        </Card>
      ) : null}
      {error ? <Text style={s.error}>{error}</Text> : null}
      {loading ? (
        <View style={s.row}>
          <ActivityIndicator color={colors.violet} />
          <Text style={s.muted}>AI reja tuzmoqda…</Text>
        </View>
      ) : (
        <Button title={aiData ? 'Qayta so‘rash' : 'AI tavsiyasini olish'} variant="secondary" icon="sparkles-outline" onPress={askAi} />
      )}
      <Text style={s.muted}>
        AI’ga faqat darslar, vazifalar va maqsadlar sarlavhalari hamda raqamlar yuboriladi{prefs.includeFinance ? (financeConsent ? ', moliya — yig‘ma raqamlar' : '; moliya yuborilmaydi (ruxsat yo‘q)') : ''}.
      </Text>

      {/* Sozlamalar */}
      <SectionTitle>Eslatma vaqti</SectionTitle>
      <Card>
        <ToggleTime label="Ertalabki hisobot" value={prefs.morning} fallback="07:30" onChange={(v) => setPrefs({ morning: v })} />
        <ToggleTime label="Kechki hisobot" value={prefs.evening} fallback="21:00" onChange={(v) => setPrefs({ evening: v })} />
        <View style={s.between}>
          <Text style={[s.text, s.flex]}>Hisobotda moliya</Text>
          <Switch value={prefs.includeFinance} onValueChange={(v) => setPrefs({ includeFinance: v })} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="Hisobotda moliya qismi" />
        </View>
        {(prefs.morning || prefs.evening) && !remindersOn ? (
          <Notice icon="notifications-off-outline">
            Eslatma kelishi uchun umumiy eslatmalarni yoqing.{' '}
            <Text style={styles.link} onPress={() => router.push('/bildirishnomalar')} accessibilityRole="link">
              Eslatmalar sozlamasi
            </Text>
          </Notice>
        ) : null}
      </Card>
    </ScrollView>
  );
}

function Line({ icon, text, sub, tone = 'blue' }: { icon: IconName; text: string; sub?: string; tone?: 'blue' | 'red' | 'green' | 'amber' | 'violet' | 'cyan' | 'pink' | 'lime' | 'textMuted' }) {
  const s = useBlockStyles();
  const colors = useColors();
  return (
    <View style={s.row}>
      <Ionicons name={icon} size={18} color={colors[tone]} />
      <Text style={[s.text, s.flex]}>
        {text}
        {sub ? <Text style={s.muted}>{`  ·  ${sub}`}</Text> : null}
      </Text>
    </View>
  );
}

function Tips({ tips }: { tips: string[] }) {
  if (!tips.length) return null;
  return (
    <>
      <SectionTitle>Tavsiyalar</SectionTitle>
      <Card>
        {tips.map((t) => (
          <Line key={t} icon="bulb-outline" tone="amber" text={t} />
        ))}
      </Card>
    </>
  );
}

function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={label}>
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

function ToggleTime({ label, value, fallback, onChange }: { label: string; value: string | null; fallback: string; onChange: (v: string | null) => void }) {
  const s = useBlockStyles();
  const colors = useColors();
  return (
    <View>
      <View style={s.between}>
        <Text style={[s.text, s.flex]}>{label}</Text>
        <Switch value={value !== null} onValueChange={(on) => onChange(on ? fallback : null)} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel={label} />
      </View>
      {value !== null ? <TimeField label="Vaqt" value={value} onChange={onChange} /> : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  chip: { backgroundColor: colors.green + '1F', borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 6 },
  chipText: { ...typography.subhead, fontWeight: '600', color: colors.green },
  score: { ...typography.title2 },
  link: { ...typography.subhead, fontWeight: '600', color: colors.blue },
}));
