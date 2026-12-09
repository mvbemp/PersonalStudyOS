// BYUDJET VA LIMITLAR — oylik umumiy byudjet, kategoriyalar bo'yicha limit, ogohlantirish chegarasi.

import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { FieldLabel } from '@/components/form/TextField';
import { Card, ProgressBar, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { budgetStatus, type LimitStatus } from '@/features/finance/analytics';
import { useFinanceStore } from '@/features/finance/store';
import { EXPENSE_CATEGORIES } from '@/features/finance/types';
import { todayISO } from '@/lib/dates';
import { formatAmountInput, formatNumber, parseAmountInput } from '@/lib/money';
import { makeStyles, radius, spacing, typography, useColors, type Tone } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

const toneFor = (s?: LimitStatus | null): Tone => (!s ? 'blue' : s.level === 'oshdi' ? 'red' : s.level === 'yaqin' ? 'amber' : 'green');

function AmountInput({ value, onCommit, label }: { value: number | null; onCommit: (v: number | null) => void; label: string }) {
  const styles = useStyles();
  const colors = useColors();
  const [text, setText] = useState(value ? formatNumber(value) : '');
  return (
    <View style={styles.inputWrap}>
      <TextInput
        value={text}
        onChangeText={(v) => setText(formatAmountInput(v))}
        onBlur={() => onCommit(parseAmountInput(text) || null)}
        onSubmitEditing={() => onCommit(parseAmountInput(text) || null)}
        keyboardType="number-pad"
        placeholder="limit yo‘q"
        placeholderTextColor={colors.textMuted + '99'}
        style={styles.input}
        accessibilityLabel={label}
      />
      <Text style={styles.suffix}>so‘m</Text>
    </View>
  );
}

export default function BudgetScreen() {
  const b = useBlockStyles();
  const colors = useColors();
  const { transactions, budget, setBudget, setCategoryLimit } = useFinanceStore(useShallow((s) => ({ transactions: s.transactions, budget: s.budget, setBudget: s.setBudget, setCategoryLimit: s.setCategoryLimit })));
  const month = todayISO().slice(0, 7);
  const status = useMemo(() => budgetStatus(transactions, budget, month), [transactions, budget, month]);
  const spentBy = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of transactions) if (t.type === 'xarajat' && t.date.startsWith(month)) m.set(t.category, (m.get(t.category) ?? 0) + t.amount);
    return m;
  }, [transactions, month]);
  const totalSpent = [...spentBy.values()].reduce((n, v) => n + v, 0);

  return (
    <KeyboardAvoidingView style={b.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={b.content} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={b.title}>Oylik byudjet</Text>
          <Text style={b.muted}>Shu oyda jami qancha sarflashni rejalashtirasiz. Bu oy sarflangan: {formatNumber(totalSpent)} so‘m.</Text>
          <AmountInput value={budget.monthlyLimit} onCommit={(v) => setBudget({ monthlyLimit: v })} label="Oylik byudjet" />
          {status.total && (
            <>
              <ProgressBar percent={status.total.ratio * 100} tone={toneFor(status.total)} />
              <Text style={[b.muted, { color: colors[toneFor(status.total)] }]}>
                {status.total.level === 'oshdi' ? `Byudjet ${formatNumber(-status.total.left)} so‘mga oshdi` : `${Math.round(status.total.ratio * 100)}% ishlatildi · ${formatNumber(status.total.left)} so‘m qoldi`}
              </Text>
            </>
          )}
        </Card>

        <FieldLabel>Qachon ogohlantirilsin</FieldLabel>
        <ChipSelect options={[0.7, 0.8, 0.9].map((v) => ({ value: v, label: `${Math.round(v * 100)}% da` }))} value={budget.warnAt} onChange={(v) => setBudget({ warnAt: v })} equalWidth />

        <SectionTitle>Kategoriyalar bo‘yicha limit</SectionTitle>
        {EXPENSE_CATEGORIES.map((c) => {
          const limit = budget.categoryLimits[c.key] ?? null;
          const st = status.categories.find((x) => x.key === c.key);
          const spent = spentBy.get(c.key) ?? 0;
          return (
            <Card key={c.key}>
              <View style={b.row}>
                <Ionicons name={c.icon} size={20} color={colors[c.tone]} />
                <Text style={[b.title, b.flex]}>{c.label}</Text>
                <Text style={b.muted}>{formatNumber(spent)} so‘m</Text>
              </View>
              <AmountInput value={limit} onCommit={(v) => setCategoryLimit(c.key, v)} label={`${c.label} limiti`} />
              {st && <ProgressBar percent={st.ratio * 100} tone={toneFor(st)} />}
              {st && st.level !== 'normal' && (
                <Text style={[b.muted, { color: colors[toneFor(st)] }]}>{st.level === 'oshdi' ? `Limit ${formatNumber(-st.left)} so‘mga oshdi` : `${Math.round(st.ratio * 100)}% — ${formatNumber(st.left)} so‘m qoldi`}</Text>
              )}
            </Card>
          );
        })}
        <Text style={b.muted}>Xarajat qo‘shganingizda limitga yaqinlashsangiz yoki oshirsangiz — darhol ogohlantirish chiqadi (AI yordamchi orqali qo‘shilganda ham).</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceLight, borderRadius: radius.md, paddingHorizontal: spacing.md },
  input: { flex: 1, minHeight: 44, color: colors.text, ...typography.headline },
  suffix: { ...typography.footnote, color: colors.textMuted },
}));
