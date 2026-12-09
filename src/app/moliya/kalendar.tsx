// MOLIYAVIY KALENDAR — har kunning daromad/xarajati, kelajakdagi takroriy to'lovlar va qarz muddatlari.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Card, useBlockStyles } from '@/components/ui/Blocks';
import { calendarMonth, debtRemaining } from '@/features/finance/analytics';
import { TransactionItem } from '@/features/finance/components/TransactionItem';
import { useFinanceStore } from '@/features/finance/store';
import { monthMatrix } from '@/features/planner/utils';
import { formatMonthYear, formatRelativeDate, todayISO } from '@/lib/dates';
import { formatCompact, formatNumber } from '@/lib/money';
import { makeStyles, radius, spacing, textSize, typography, useColors } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

const WEEK = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];

export default function FinanceCalendarScreen() {
  const b = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { transactions, recurring, debts } = useFinanceStore(useShallow((s) => ({ transactions: s.transactions, recurring: s.recurring, debts: s.debts })));
  const today = todayISO();
  const [cursor, setCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selected, setSelected] = useState(today);
  const y = cursor.getFullYear();
  const m = cursor.getMonth();
  const days = useMemo(() => calendarMonth(transactions, recurring, debts, y, m, today), [transactions, recurring, debts, y, m, today]);
  const matrix = useMemo(() => monthMatrix(y, m), [y, m]);
  const day = days.get(selected);
  const dayTx = useMemo(() => transactions.filter((t) => t.date === selected).sort((a, z) => z.createdAt - a.createdAt), [transactions, selected]);
  const shift = (d: number) => setCursor(new Date(y, m + d, 1));

  return (
    <ScrollView style={b.container} contentContainerStyle={b.content}>
      <View style={b.between}>
        <Pressable onPress={() => shift(-1)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Oldingi oy">
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[b.title, { textTransform: 'capitalize' }]}>{formatMonthYear(cursor)}</Text>
        <Pressable onPress={() => shift(1)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Keyingi oy">
          <Ionicons name="chevron-forward" size={22} color={colors.text} />
        </Pressable>
      </View>
      <Card style={{ padding: spacing.sm }}>
        <View style={styles.week}>
          {WEEK.map((w) => (
            <Text key={w} style={styles.weekText}>
              {w}
            </Text>
          ))}
        </View>
        {matrix.map((row, i) => (
          <View key={i} style={styles.week}>
            {row.map((iso) => {
              const d = days.get(iso);
              const inMonth = iso.slice(5, 7) === String(m + 1).padStart(2, '0');
              const isSel = iso === selected;
              return (
                <Pressable
                  key={iso}
                  onPress={() => setSelected(iso)}
                  style={[styles.cell, isSel && { backgroundColor: colors.blue + '26', borderColor: colors.blue }, iso === today && !isSel && { borderColor: colors.border }]}
                  accessibilityRole="button"
                  accessibilityLabel={`${iso}${d?.expense ? `, xarajat ${formatNumber(d.expense)}` : ''}${d?.income ? `, daromad ${formatNumber(d.income)}` : ''}`}
                >
                  <Text style={[styles.dayNum, !inMonth && { opacity: 0.35 }, iso === today && { color: colors.blue, fontWeight: '800' }]}>{Number(iso.slice(8))}</Text>
                  {d?.expense ? <Text style={[styles.amt, { color: colors.red }]} numberOfLines={2}>{formatCompact(d.expense)}</Text> : null}
                  {d?.income ? <Text style={[styles.amt, { color: colors.green }]} numberOfLines={2}>{formatCompact(d.income)}</Text> : null}
                  <View style={styles.dots}>
                    {d?.recurring.length ? <View style={[styles.dot, { backgroundColor: colors.violet }]} /> : null}
                    {d?.debtsDue.length ? <View style={[styles.dot, { backgroundColor: colors.amber }]} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
        <Text style={[b.muted, { textAlign: 'center' }]}>● binafsha — rejadagi takroriy to‘lov · ● sariq — qarz muddati</Text>
      </Card>

      <Text style={b.title}>{formatRelativeDate(selected)}</Text>
      {day?.recurring.map((r) => (
        <Card key={r.id} style={{ borderColor: colors.violet + '66' }}>
          <Text style={b.text}>
            🔁 {r.note}: {r.type === 'xarajat' ? '−' : '+'}
            {formatNumber(r.amount)} so‘m (rejada)
          </Text>
        </Card>
      ))}
      {day?.debtsDue.map((d) => (
        <Card key={d.id} style={{ borderColor: colors.amber + '66' }} onPress={() => router.push('/moliya/qarzlar' as never)}>
          <Text style={b.text}>
            ⏰ {d.direction === 'oldim' ? `${d.person}ga qaytarish` : `${d.person} qaytarishi kerak`}: {formatNumber(debtRemaining(d))} so‘m
          </Text>
        </Card>
      ))}
      {dayTx.length > 0 ? (
        <Card>
          {dayTx.map((t) => (
            <TransactionItem key={t.id} transaction={t} onPress={() => router.push({ pathname: '/moliya/amal', params: { id: t.id } })} />
          ))}
        </Card>
      ) : (
        !day?.recurring.length && !day?.debtsDue.length && <Text style={b.muted}>Bu kunda yozuv yo‘q.</Text>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  week: { flexDirection: 'row' },
  weekText: { flex: 1, textAlign: 'center', ...typography.caption, color: colors.textMuted, paddingVertical: 4 },
  cell: { flex: 1, minHeight: 56, margin: 1, borderRadius: radius.sm, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', paddingTop: 4 },
  dayNum: { ...typography.footnote, color: colors.text },
  amt: { fontSize: textSize.caption2, lineHeight: 12, fontWeight: '700', textAlign: 'center' }, // tor katakda summa ikki qatorga bo'linadi ("120 / ming")
  dots: { flexDirection: 'row', gap: 2, marginTop: 1 },
  dot: { width: 5, height: 5, borderRadius: radius.full },
}));
