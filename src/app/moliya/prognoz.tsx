// MOLIYAVIY PROGNOZ VA OBUNALAR — hammasi TAXMIN: shu oyning o'rtacha kunlik xarajati, qolgan takroriy
// to'lovlar va oxirgi 3 oy o'rtachasi asosida (telefonda hisoblanadi, AI'siz).

import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { Card, Notice, ProgressBar, SectionTitle, Stat, useBlockStyles } from '@/components/ui/Blocks';
import { useFinanceStore } from '@/features/finance/store';
import { FREQUENCIES, getCategory } from '@/features/finance/types';
import { forecastMonth, forecastNextMonths, subscriptionSummary } from '@/features/finance/wallets';
import { formatShortDate, todayISO } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useColors } from '@/theme';

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

export default function ForecastScreen() {
  const s = useBlockStyles();
  const colors = useColors();
  const router = useRouter();
  const { transactions, recurring, budget } = useFinanceStore(useShallow((x) => ({ transactions: x.transactions, recurring: x.recurring, budget: x.budget })));
  const today = todayISO();
  const f = useMemo(() => forecastMonth(transactions, recurring, today), [transactions, recurring, today]);
  const next = useMemo(() => forecastNextMonths(transactions, recurring, today, 3), [transactions, recurring, today]);
  const subs = useMemo(() => subscriptionSummary(recurring, today), [recurring, today]);
  const overBudget = budget.monthlyLimit !== null && f.projectedExpense > budget.monthlyLimit;

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Notice icon="information-circle-outline" tone="blue">
        Bu — taxmin, kafolat emas. Hisob: shu oydagi o‘rtacha kunlik xarajat + qolgan takroriy to‘lovlar. Ishonchlilik: {f.confidence === 'yaxshi' ? 'yaxshi' : f.confidence === 'o‘rta' ? 'o‘rtacha' : 'past (ma’lumot kam)'}.
      </Notice>

      <SectionTitle>Oy oxirigacha ({f.daysLeft} kun)</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat value={formatMoney(f.projectedExpense)} label="kutilgan xarajat" tone={overBudget ? 'red' : 'amber'} />
          <Stat value={formatMoney(f.projectedNet)} label="kutilgan qoldiq" tone={f.projectedNet < 0 ? 'red' : 'green'} />
        </View>
        <Text style={s.muted}>
          Hozirgacha: {formatMoney(f.spent)} · kuniga o‘rtacha {formatMoney(f.dailyAvg)} · oldinda takroriy to‘lovlar {formatMoney(f.upcomingRecurring)}
        </Text>
        {budget.monthlyLimit !== null ? (
          <>
            <ProgressBar percent={(f.projectedExpense / budget.monthlyLimit) * 100} tone={overBudget ? 'red' : 'green'} />
            <Text style={[s.muted, overBudget && { color: colors.red }]}>
              {overBudget ? `Shu sur’atda oylik byudjetdan ${formatMoney(f.projectedExpense - budget.monthlyLimit)} oshib ketadi` : `Byudjet ichida (${formatMoney(budget.monthlyLimit)})`}
            </Text>
          </>
        ) : null}
      </Card>

      <SectionTitle>Keyingi oylar</SectionTitle>
      <Card>
        {next.map((m) => (
          <View key={m.month} style={s.between}>
            <Text style={[s.text, s.flex]}>{MONTHS[Number(m.month.slice(5)) - 1]}</Text>
            <Text style={s.muted}>
              +{formatMoney(m.income)} / −{formatMoney(m.expense)}
            </Text>
            <Text style={[s.text, { color: m.income - m.expense < 0 ? colors.red : colors.green, minWidth: 90, textAlign: 'right' }]}>{formatMoney(m.income - m.expense)}</Text>
          </View>
        ))}
        <Text style={s.muted}>Oxirgi 3 oyning o‘rtachasi va takroriy to‘lovlar asosida.</Text>
      </Card>

      <SectionTitle>Obunalar va doimiy to‘lovlar</SectionTitle>
      {subs.items.length === 0 ? (
        <Notice tone="textMuted">Takroriy xarajat yo‘q. Internet, telefon, Netflix kabi to‘lovlarni «Takroriy» bo‘limida qo‘shing.</Notice>
      ) : (
        <Card>
          <View style={{ flexDirection: 'row' }}>
            <Stat value={formatMoney(subs.monthly)} label="oyiga" tone="violet" />
            <Stat value={formatMoney(subs.yearly)} label="yiliga" tone="amber" />
          </View>
          {subs.items.map((i) => (
            <Pressable key={i.rule.id} onPress={() => router.push('/moliya/takroriy')} style={s.between} accessibilityRole="button" accessibilityLabel={`${i.rule.note || getCategory(i.rule.category).label}: oyiga ${formatMoney(i.monthly)}`}>
              <View style={s.flex}>
                <Text style={s.text}>{i.rule.note || getCategory(i.rule.category).label}</Text>
                <Text style={s.muted}>
                  {formatMoney(i.rule.amount)} · {FREQUENCIES.find((x) => x.value === i.rule.frequency)?.label.toLowerCase()}
                  {i.next ? ` · keyingisi ${formatShortDate(i.next)}` : ''}
                </Text>
              </View>
              <Text style={s.text}>{formatMoney(i.monthly)}/oy</Text>
            </Pressable>
          ))}
          <Text style={s.muted}>Keragi yo‘q obunalarni o‘chirsangiz, yiliga shuncha tejaysiz.</Text>
        </Card>
      )}
    </ScrollView>
  );
}
