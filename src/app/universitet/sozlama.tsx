// BAHOLASH QOIDASI VA SEMESTRLAR — universitetingiz qoidasiga moslang.
//   Vazn: har baho o'z vazni bilan (avvalgi usul).
//   Ulush: JN / ON / MT / YN foiz ulushlari (yig'indi 100%), o'tish chegarasi, YN ga kirish sharti,
//   qoldirilgan darslar chegarasi.

import { useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/Button';
import { Card, Notice, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useAcademicStore } from '@/features/studyCenter/stores';
import { confirmAction } from '@/lib/confirm';
import { showInfo } from '@/lib/dialog';
import { GRADE_TYPES, validatePolicy, type AssessmentPolicy, type GradeType } from '@/lib/gpa';
import { haptics } from '@/lib/haptics';
import { makeStyles, MIN_TOUCH, radius, spacing, typography, useColors } from '@/theme';

const SHORT: Partial<Record<GradeType, string>> = { joriy: 'JN', oraliq: 'ON', mustaqil: 'MT', yakuniy: 'YN' };
const num = (v: string) => (v.trim() === '' ? NaN : Number(v.replace(',', '.')));

export default function PolicyScreen() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const { policy, setPolicy, semesters, updateSemester, deleteSemester } = useAcademicStore(
    useShallow((x) => ({ policy: x.policy, setPolicy: x.setPolicy, semesters: x.semesters, updateSemester: x.updateSemester, deleteSemester: x.deleteSemester })),
  );
  const [mode, setMode] = useState(policy.mode);
  const [shares, setShares] = useState<Record<GradeType, string>>(() => Object.fromEntries(GRADE_TYPES.map((t) => [t.value, String(policy.shares[t.value] ?? 0)])) as Record<GradeType, string>);
  const [pass, setPass] = useState(String(policy.passPercent));
  const [admissionOn, setAdmissionOn] = useState(policy.admissionMin !== null);
  const [admission, setAdmission] = useState(String(policy.admissionMin ?? 50));
  const [absence, setAbsence] = useState(String(policy.absenceLimit));
  const [error, setError] = useState<string | null>(null);
  const [names, setNames] = useState<Record<string, string>>(() => Object.fromEntries(semesters.map((x) => [x.id, x.name])));

  const sum = GRADE_TYPES.reduce((n, t) => n + (Number.isFinite(num(shares[t.value])) ? num(shares[t.value]) : 0), 0);

  const save = () => {
    const next: AssessmentPolicy = {
      mode,
      shares: Object.fromEntries(GRADE_TYPES.map((t) => [t.value, Number.isFinite(num(shares[t.value])) ? num(shares[t.value]) : NaN])) as Record<GradeType, number>,
      passPercent: num(pass),
      admissionMin: admissionOn ? num(admission) : null,
      absenceLimit: num(absence),
    };
    const err = validatePolicy(next);
    if (err) {
      haptics.error();
      return setError(err);
    }
    setPolicy(next);
    setError(null);
    haptics.success();
    showInfo('Saqlandi', 'Baholash qoidasi yangilandi. GPA va natijalar qayta hisoblandi.');
  };

  const removeSemester = async (id: string, name: string) => {
    const ok = await confirmAction({ title: 'Semestrni o‘chirish', message: `«${name}» o‘chiriladi.`, confirmText: 'O‘chirish', destructive: true });
    if (ok && !deleteSemester(id)) showInfo('O‘chirib bo‘lmaydi', 'Bu semestrda baho yoki davomat bor (yoki bu yagona semestr). Avval ularni o‘chiring.');
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <SectionTitle>Natija qanday hisoblanadi</SectionTitle>
      <SegmentedControl
        options={[
          { value: 'vazn', label: 'Har baho vazni' },
          { value: 'ulush', label: 'JN/ON/YN ulushlari' },
        ]}
        value={mode}
        onChange={setMode}
        accessibilityLabel="Hisoblash usuli"
      />
      {mode === 'ulush' ? (
        <Card>
          {GRADE_TYPES.map((t) => (
            <View key={t.value} style={s.between}>
              <Text style={[s.text, s.flex]}>
                {t.label}
                {SHORT[t.value] ? ` (${SHORT[t.value]})` : ''}
              </Text>
              <TextInput
                value={shares[t.value]}
                onChangeText={(v) => setShares((x) => ({ ...x, [t.value]: v }))}
                keyboardType="numeric"
                style={styles.num}
                maxLength={3}
                accessibilityLabel={`${t.label} ulushi, foiz`}
              />
              <Text style={s.muted}>%</Text>
            </View>
          ))}
          <Text style={[s.muted, Math.round(sum) !== 100 && { color: colors.red }]}>Yig‘indi: {Math.round(sum)}% (100% bo‘lishi kerak)</Text>
          <Text style={s.muted}>Hali kiritilmagan nazorat turlari hisobga olinmaydi — natija «taxminiy» deb ko‘rsatiladi.</Text>
        </Card>
      ) : (
        <Notice icon="information-circle-outline" tone="blue">
          Har bir bahoning o‘z vazni bor (baho qo‘shishda kiritiladi). Bu — avvalgi usul.
        </Notice>
      )}

      <Card>
        <Row label="O‘tish chegarasi" value={pass} onChange={setPass} />
        <Row label="Qoldirish chegarasi" value={absence} onChange={setAbsence} />
        <View style={s.between}>
          <Text style={[s.text, s.flex]}>YN ga kirish sharti</Text>
          <Switch value={admissionOn} onValueChange={setAdmissionOn} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="YN ga kirish sharti" />
        </View>
        {admissionOn ? <Row label="YN oldidan kamida" value={admission} onChange={setAdmission} /> : null}
      </Card>
      {error ? <Text style={s.error}>{error}</Text> : null}
      <Button title="Saqlash" icon="checkmark" onPress={save} />

      <SectionTitle>Semestrlar</SectionTitle>
      <Card>
        {semesters.map((sem) => (
          <View key={sem.id} style={s.row}>
            <TextInput
              value={names[sem.id] ?? sem.name}
              onChangeText={(v) => setNames((x) => ({ ...x, [sem.id]: v }))}
              onBlur={() => updateSemester(sem.id, { name: names[sem.id] ?? sem.name })}
              style={[styles.input, s.flex]}
              maxLength={40}
              accessibilityLabel={`Semestr nomi: ${sem.name}`}
            />
            <Pressable onPress={() => removeSemester(sem.id, sem.name)} style={styles.del} accessibilityRole="button" accessibilityLabel={`${sem.name}ni o‘chirish`}>
              <Text style={{ color: colors.red, fontWeight: '700' }}>✕</Text>
            </Pressable>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

function Row({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const s = useBlockStyles();
  const styles = useStyles();
  return (
    <View style={s.between}>
      <Text style={[s.text, s.flex]}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} keyboardType="numeric" style={styles.num} maxLength={3} accessibilityLabel={`${label}, foiz`} />
      <Text style={s.muted}>%</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  num: { ...typography.body, color: colors.text, backgroundColor: colors.surfaceLight, borderRadius: radius.sm, width: 64, minHeight: 40, textAlign: 'center' },
  input: { ...typography.body, color: colors.text, backgroundColor: colors.surfaceLight, borderRadius: radius.sm, paddingHorizontal: spacing.md, minHeight: 40 },
  del: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
}));
