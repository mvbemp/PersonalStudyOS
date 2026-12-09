// JAMG'ARMA MAQSADLARI — maqsad, muddat, qo'shish/qaytarib olish va "oyiga qancha kerak".

import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { DateField } from '@/components/form/DateField';
import { TextField } from '@/components/form/TextField';
import { Card, ProgressBar, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { goalPlan } from '@/features/finance/analytics';
import { useFinanceStore } from '@/features/finance/store';
import type { SavingsGoal } from '@/features/finance/types';
import { addDaysISO, formatShortDate, todayISO } from '@/lib/dates';
import { confirmAction } from '@/lib/confirm';
import { showError } from '@/lib/dialog';
import { formatAmountInput, formatNumber, isValidAmount, parseAmountInput } from '@/lib/money';
import { useColors } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

function GoalCard({ goal }: { goal: SavingsGoal }) {
  const b = useBlockStyles();
  const colors = useColors();
  const { contribute, deleteGoal } = useFinanceStore(useShallow((s) => ({ contribute: s.contribute, deleteGoal: s.deleteGoal })));
  const [amount, setAmount] = useState('');
  const today = todayISO();
  const p = goalPlan(goal, today);

  const move = (sign: 1 | -1) => {
    const v = parseAmountInput(amount);
    if (!isValidAmount(v)) return showError('Summani kiriting');
    if (sign < 0 && v > p.saved) return showError(`Maqsadda faqat ${formatNumber(p.saved)} so‘m bor`);
    contribute(goal.id, sign * v, today);
    setAmount('');
  };
  const remove = async () => {
    if (await confirmAction({ title: 'Maqsadni o‘chirish', message: `«${goal.title}» o‘chiriladi.`, confirmText: 'O‘chirish', destructive: true })) deleteGoal(goal.id);
  };

  return (
    <Card>
      <View style={b.between}>
        <Text style={[b.title, b.flex]}>
          {p.percent >= 100 ? '🎉 ' : ''}
          {goal.title}
        </Text>
        <Pressable onPress={remove} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${goal.title} maqsadini o‘chirish`}>
          <Ionicons name="trash-outline" size={18} color={colors.red} />
        </Pressable>
      </View>
      <Text style={b.muted}>
        {formatNumber(p.saved)} / {formatNumber(goal.target)} so‘m · {p.percent}%{goal.deadline ? ` · muddat ${formatShortDate(goal.deadline)}` : ''}
      </Text>
      <ProgressBar percent={p.percent} tone={p.percent >= 100 ? 'green' : 'blue'} />
      {p.perMonth !== null && <Text style={[b.muted, { color: colors.blue }]}>Muddatga yetish uchun oyiga ~{formatNumber(p.perMonth)} so‘m qo‘shing</Text>}
      <TextField label="" value={amount} onChangeText={(v) => setAmount(formatAmountInput(v))} placeholder="Summa" keyboardType="number-pad" accessibilityLabel={`${goal.title}: summa`} />
      <View style={b.wrap}>
        <Button title="Qo‘shish" icon="add" onPress={() => move(1)} style={b.flex} />
        <Button title="Olish" icon="remove" variant="secondary" onPress={() => move(-1)} style={b.flex} />
      </View>
    </Card>
  );
}

export default function GoalsScreen() {
  const b = useBlockStyles();
  const { goals, addGoal } = useFinanceStore(useShallow((s) => ({ goals: s.goals, addGoal: s.addGoal })));
  const [show, setShow] = useState(goals.length === 0);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState<string | null>(null);

  const create = () => {
    const t = parseAmountInput(target);
    if (!title.trim() || !isValidAmount(t)) return showError('Nomi va summasini kiriting');
    if (deadline && deadline <= todayISO()) return showError('Muddat kelajakda bo‘lsin');
    addGoal({ title: title.trim().slice(0, 60), target: t, deadline });
    setTitle('');
    setTarget('');
    setDeadline(null);
    setShow(false);
  };

  return (
    <KeyboardAvoidingView style={b.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={b.content} keyboardShouldPersistTaps="handled">
        <Text style={b.muted}>Jamg‘arma — balansingizning bir qismini maqsad uchun «ajratib qo‘yish». Balans o‘zgarmaydi, lekin qancha pul band ekanini ko‘rasiz.</Text>
        {show ? (
          <Card>
            <TextField label="Maqsad" value={title} onChangeText={setTitle} placeholder="Masalan: Noutbuk" />
            <TextField label="Kerakli summa" value={target} onChangeText={(v) => setTarget(formatAmountInput(v))} keyboardType="number-pad" placeholder="5 000 000" />
            <DateField
              label="Muddat (ixtiyoriy)"
              value={deadline}
              onChange={setDeadline}
              quickOptions={[
                { label: 'Muddatsiz', value: null },
                { label: '3 oy', value: addDaysISO(91) },
                { label: '6 oy', value: addDaysISO(182) },
                { label: '1 yil', value: addDaysISO(365) },
              ]}
            />
            <Button title="Maqsad yaratish" icon="trophy-outline" onPress={create} />
          </Card>
        ) : (
          <Button title="Yangi maqsad" icon="add" onPress={() => setShow(true)} />
        )}
        <SectionTitle>Maqsadlar</SectionTitle>
        {goals.length === 0 ? <EmptyState icon="trophy-outline" title="Hali maqsad yo‘q" text="Noutbuk, sayohat, kontrakt — maqsad qo‘ying va asta-sekin jamg‘aring." /> : goals.map((g) => <GoalCard key={g.id} goal={g} />)}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
