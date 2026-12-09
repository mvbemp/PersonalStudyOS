// SALOMATLIK — sport mashg'ulotlari, suv ichish (maqsad va eslatma vaqtlari), uyqu qaydlari.
// Bu ma'lumotlar faqat telefonda; AI'ga hech qachon yuborilmaydi. Tibbiy maslahat emas.

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { ChipSelect } from '@/components/form/ChipSelect';
import { TimeField } from '@/components/form/TimeField';
import { Button } from '@/components/ui/Button';
import { Card, Notice, ProgressBar, SectionTitle, Stat, useBlockStyles } from '@/components/ui/Blocks';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { sleepMinutes, sleepStats, workoutWeek } from '@/features/lifeos/life';
import { useHealthStore } from '@/features/lifeos/store';
import { useSettingsStore } from '@/features/settings/store';
import { formatShortDate, todayISO } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { MIN_TOUCH, makeStyles, radius, spacing, textSize, useColors } from '@/theme';

type Tab = 'sport' | 'suv' | 'uyqu';
const KINDS = ['Yugurish', 'Yurish', 'Zal', 'Futbol', 'Suzish', 'Yoga', 'Velosiped'].map((k) => ({ value: k, label: k }));
const MINUTES = [15, 30, 45, 60, 90].map((m) => ({ value: m, label: `${m} daq` }));
const hm = (m: number) => `${Math.floor(m / 60)} soat ${m % 60} daq`;

export default function HealthScreen() {
  const s = useBlockStyles();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'suv' || params.tab === 'uyqu' ? params.tab : 'sport');
  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <SegmentedControl
        options={[
          { value: 'sport', label: 'Sport' },
          { value: 'suv', label: 'Suv' },
          { value: 'uyqu', label: 'Uyqu' },
        ]}
        value={tab}
        onChange={setTab}
        accessibilityLabel="Salomatlik bo‘limi"
      />
      {tab === 'sport' ? <Sport /> : tab === 'suv' ? <Water /> : <Sleep />}
      <Notice icon="lock-closed-outline" tone="textMuted">
        Sog‘liq ma’lumotlari faqat telefoningizda saqlanadi va AI’ga yuborilmaydi. Bu tibbiy maslahat emas — sog‘lig‘ingiz haqida shifokor bilan maslahatlashing.
      </Notice>
    </ScrollView>
  );
}

function Sport() {
  const s = useBlockStyles();
  const colors = useColors();
  const { workouts, addWorkout, deleteWorkout } = useHealthStore(useShallow((x) => ({ workouts: x.workouts, addWorkout: x.addWorkout, deleteWorkout: x.deleteWorkout })));
  const [kind, setKind] = useState('Yugurish');
  const [minutes, setMinutes] = useState(30);
  const today = todayISO();
  const week = useMemo(() => workoutWeek(workouts, today), [workouts, today]);
  return (
    <>
      <Card style={{ flexDirection: 'row' }}>
        <Stat value={String(week.sessions)} label="mashg‘ulot (7 kun)" tone="green" />
        <Stat value={`${week.minutes} daq`} label="jami" tone="blue" />
      </Card>
      <Card>
        <ChipSelect options={KINDS} value={kind} onChange={setKind} />
        <ChipSelect options={MINUTES} value={minutes} onChange={setMinutes} />
        <Button
          title="Bugungi mashg‘ulotni yozish"
          icon="add"
          onPress={() => {
            if (addWorkout({ date: today, kind, minutes, note: '' })) haptics.success();
          }}
        />
      </Card>
      {workouts.slice(0, 20).map((w) => (
        <View key={w.id} style={s.row}>
          <Ionicons name="barbell-outline" size={18} color={colors.green} />
          <Text style={[s.text, s.flex]}>
            {w.kind} · {w.minutes} daq
          </Text>
          <Text style={s.muted}>{formatShortDate(w.date)}</Text>
          <Pressable onPress={() => deleteWorkout(w.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${w.kind} yozuvini o‘chirish`}>
            <Ionicons name="close" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      ))}
    </>
  );
}

function Water() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const { water, waterLog, drink, setWater } = useHealthStore(useShallow((x) => ({ water: x.water, waterLog: x.waterLog, drink: x.drink, setWater: x.setWater })));
  const remindersOn = useSettingsStore((x) => x.reminders.enabled);
  const today = todayISO();
  const count = waterLog[today] ?? 0;
  const [time, setTime] = useState('10:00');
  return (
    <>
      <Card>
        <Text style={[styles.big, { color: colors.cyan }]}>
          {count} / {water.goal}
        </Text>
        <Text style={[s.muted, { textAlign: 'center' }]}>stakan (≈ {((count * water.glassMl) / 1000).toFixed(1)} l)</Text>
        <ProgressBar percent={(count / water.goal) * 100} tone="cyan" />
        <View style={styles.waterRow}>
          <Pressable onPress={() => drink(-1)} style={styles.round} accessibilityRole="button" accessibilityLabel="Bir stakan kamaytirish">
            <Ionicons name="remove" size={26} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={() => {
              haptics.tap();
              drink(1);
            }}
            style={[styles.round, styles.main]}
            accessibilityRole="button"
            accessibilityLabel="Bir stakan suv ichdim"
          >
            <Ionicons name="water" size={30} color={colors.onAccent} />
          </Pressable>
        </View>
      </Card>
      <SectionTitle>Kunlik maqsad</SectionTitle>
      <ChipSelect options={[6, 8, 10, 12].map((g) => ({ value: g, label: `${g} stakan` }))} value={water.goal} onChange={(goal) => setWater({ goal })} />
      <SectionTitle>Eslatma vaqtlari</SectionTitle>
      <Card>
        {water.reminders.length === 0 ? <Text style={s.muted}>Eslatma yo‘q</Text> : null}
        {water.reminders.map((t) => (
          <View key={t} style={s.between}>
            <Text style={s.text}>{t}</Text>
            <Pressable onPress={() => setWater({ reminders: water.reminders.filter((x) => x !== t) })} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${t} eslatmasini o‘chirish`}>
              <Ionicons name="close" size={18} color={colors.textMuted} />
            </Pressable>
          </View>
        ))}
        <TimeField label="Yangi vaqt" value={time} onChange={setTime} />
        <Button title="Eslatma qo‘shish" variant="secondary" icon="alarm-outline" onPress={() => setWater({ reminders: [...new Set([...water.reminders, time])].sort() })} />
        {!remindersOn && water.reminders.length ? <Text style={s.muted}>Eslatma kelishi uchun Profil → Eslatmalar yoqilgan bo‘lsin.</Text> : null}
      </Card>
    </>
  );
}

function Sleep() {
  const s = useBlockStyles();
  const styles = useStyles();
  const { sleep, addSleep, deleteSleep } = useHealthStore(useShallow((x) => ({ sleep: x.sleep, addSleep: x.addSleep, deleteSleep: x.deleteSleep })));
  const [bed, setBed] = useState('23:00');
  const [wake, setWake] = useState('07:00');
  const [quality, setQuality] = useState<1 | 2 | 3 | 4 | 5>(4);
  const today = todayISO();
  const st = useMemo(() => sleepStats(sleep, today, 7), [sleep, today]);
  return (
    <>
      <Card style={{ flexDirection: 'row' }}>
        <Stat value={st.avgMinutes === null ? '—' : hm(st.avgMinutes)} label="o‘rtacha (7 kun)" tone="violet" />
        <Stat value={st.avgQuality === null ? '—' : `${st.avgQuality}/5`} label="sifat" tone="blue" />
      </Card>
      <Card>
        <Text style={s.title}>Bugungi tun</Text>
        <TimeField label="Yotdim" value={bed} onChange={setBed} />
        <TimeField label="Turdim" value={wake} onChange={setWake} />
        <Text style={s.muted}>Davomiylik: {hm(sleepMinutes(bed, wake))}</Text>
        <ChipSelect options={[1, 2, 3, 4, 5].map((q) => ({ value: q, label: '★'.repeat(q) }))} value={quality} onChange={(q) => setQuality(q as 1 | 2 | 3 | 4 | 5)} />
        <Button
          title="Saqlash"
          icon="moon-outline"
          onPress={() => {
            if (addSleep({ date: today, bed, wake, quality })) haptics.success();
          }}
        />
      </Card>
      {sleep.slice(0, 14).map((l) => (
        <View key={l.id} style={s.row}>
          <Text style={[s.text, s.flex]}>
            {formatShortDate(l.date)} · {l.bed}–{l.wake} · {hm(sleepMinutes(l.bed, l.wake))}
          </Text>
          <Text style={s.muted}>{'★'.repeat(l.quality)}</Text>
          <Pressable onPress={() => deleteSleep(l.id)} style={styles.del} accessibilityRole="button" accessibilityLabel={`${formatShortDate(l.date)} uyqu yozuvini o‘chirish`}>
            <Text style={s.muted}>✕</Text>
          </Pressable>
        </View>
      ))}
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  big: { fontSize: textSize.display, fontWeight: '800', textAlign: 'center' },
  waterRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.lg, marginTop: spacing.sm },
  round: { width: 56, height: 56, borderRadius: radius.full, backgroundColor: colors.surfaceLight, alignItems: 'center', justifyContent: 'center' },
  main: { width: 72, height: 72, borderRadius: radius.full, backgroundColor: colors.cyan },
  del: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
}));
