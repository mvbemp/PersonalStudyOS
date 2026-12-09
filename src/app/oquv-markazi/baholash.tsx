// BAHOLASH TIZIMI — tayyor variantlardan tanlash yoki chegaralarni o'zingiz sozlash.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { FieldLabel } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { Card, useStudyStyles } from '@/features/studyCenter/components/ui';
import { useAcademicStore } from '@/features/studyCenter/stores';
import { SCALE_PRESETS, validateScale, type GradingScale } from '@/lib/gpa';
import { closeScreen } from '@/lib/navigation';
import { makeStyles, radius, spacing, typography, useColors } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

type Row = { min: string; label: string; points: string };
const toRows = (sc: GradingScale): Row[] => [...sc.bands].sort((a, b) => b.min - a.min).map((b) => ({ min: String(b.min), label: b.label, points: String(b.points) }));
const num = (v: string) => Number(v.replace(',', '.'));

export default function GradingScaleScreen() {
  const s = useStudyStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { scale, setScale } = useAcademicStore(useShallow((s) => ({ scale: s.scale, setScale: s.setScale })));
  const [presetId, setPresetId] = useState(SCALE_PRESETS.some((p) => p.id === scale.id) ? scale.id : 'custom');
  const [rows, setRows] = useState<Row[]>(toRows(scale));
  const [maxPoints, setMaxPoints] = useState(String(scale.maxPoints));
  const [error, setError] = useState<string | null>(null);

  const choose = (id: string) => {
    setPresetId(id);
    const p = SCALE_PRESETS.find((x) => x.id === id);
    if (p) {
      setRows(toRows(p));
      setMaxPoints(String(p.maxPoints));
    }
    setError(null);
  };
  const edit = (i: number, key: keyof Row, v: string) => {
    setPresetId('custom');
    setRows((r) => r.map((row, j) => (j === i ? { ...row, [key]: v } : row)));
  };

  const save = () => {
    const bands = rows.map((r) => ({ min: num(r.min), label: r.label.trim(), points: num(r.points) }));
    const problem = validateScale(bands) ?? (num(maxPoints) > 0 ? null : 'Maksimal ball musbat bo‘lsin');
    if (problem) return setError(problem);
    const preset = SCALE_PRESETS.find((p) => p.id === presetId);
    setScale(preset ?? { id: 'custom', name: 'Shaxsiy tizim', maxPoints: num(maxPoints), bands });
    closeScreen(router, '/oquv-markazi/akademik');
  };

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <FieldLabel>Tayyor tizimlar</FieldLabel>
        <ChipSelect options={[...SCALE_PRESETS.map((p) => ({ value: p.id, label: p.name })), { value: 'custom', label: 'Shaxsiy' }]} value={presetId} onChange={choose} />
        <Card>
          <View style={styles.head}>
            <Text style={[styles.headText, { flex: 1, minWidth: 0 }]}>Foizdan (≥)</Text>
            <Text style={[styles.headText, { flex: 1.4, minWidth: 0 }]}>Baho</Text>
            <Text style={[styles.headText, { flex: 1, minWidth: 0 }]}>Ball</Text>
            <View style={{ width: 28 }} />
          </View>
          {rows.map((r, i) => (
            <View key={i} style={styles.row}>
              <TextInput value={r.min} onChangeText={(v) => edit(i, 'min', v)} keyboardType="decimal-pad" style={[styles.input, { flex: 1, minWidth: 0 }]} accessibilityLabel={`${i + 1}-qator foiz`} />
              <TextInput value={r.label} onChangeText={(v) => edit(i, 'label', v)} style={[styles.input, { flex: 1.4, minWidth: 0 }]} accessibilityLabel={`${i + 1}-qator baho`} />
              <TextInput value={r.points} onChangeText={(v) => edit(i, 'points', v)} keyboardType="decimal-pad" style={[styles.input, { flex: 1, minWidth: 0 }]} accessibilityLabel={`${i + 1}-qator ball`} />
              <Pressable onPress={() => rows.length > 2 && setRows((x) => x.filter((_, j) => j !== i))} hitSlop={8} accessibilityRole="button" accessibilityLabel="Qatorni o‘chirish">
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </Pressable>
            </View>
          ))}
          <Button title="Qator qo‘shish" icon="add" variant="secondary" onPress={() => setRows((x) => [...x, { min: '', label: '', points: '' }])} />
          <View style={s.between}>
            <Text style={s.text}>Maksimal ball (GPA shkalasi)</Text>
            <TextInput value={maxPoints} onChangeText={(v) => { setPresetId('custom'); setMaxPoints(v); }} keyboardType="decimal-pad" style={[styles.input, { width: 70 }]} accessibilityLabel="Maksimal ball" />
          </View>
        </Card>
        <Text style={s.muted}>GPA = Σ (fan krediti × fan bali) / Σ kredit. Fan bali — shu fan baholarining vaznli o‘rtacha foiziga mos keladigan ball.</Text>
        {error && <Text style={s.error}>{error}</Text>}
        <Button title="Saqlash" icon="checkmark" onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  head: { flexDirection: 'row', gap: spacing.sm },
  headText: { ...typography.caption, color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: { minHeight: 40, backgroundColor: colors.surfaceLight, borderRadius: radius.sm, paddingHorizontal: 10, color: colors.text, ...typography.callout },
}));
