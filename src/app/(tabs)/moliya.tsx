// MENING MOLIYAM — balans, oylik hisobot va amallar ro'yxati.

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { EmptyState } from '@/components/ui/EmptyState';
import { FLOATING_BUTTON_SPACE, FloatingButton } from '@/components/ui/Button';
import { makeStyles, radius, spacing, useColors, readableWidth } from '@/theme';
import { TransactionItem } from '@/features/finance/components/TransactionItem';
import { useFinanceStore } from '@/features/finance/store';
import {
  expensesByCategory,
  filterByMonth,
  getBalance,
  groupByDate,
  monthKey,
  sumByType,
} from '@/features/finance/utils';
import { formatMonthYear, formatRelativeDate } from '@/lib/dates';
import { formatMoney, formatNumber } from '@/lib/money';

export default function FinanceScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const transactions = useFinanceStore((s) => s.transactions);

  // Ko'rilayotgan oy (boshida — joriy oy). Strelkalar bilan oldingi/keyingi oyga o'tiladi.
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const isCurrentMonth = monthKey(month) === monthKey(new Date());
  const shiftMonth = (delta: number) =>
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));

  const balance = useMemo(() => getBalance(transactions), [transactions]);
  const monthItems = useMemo(() => filterByMonth(transactions, monthKey(month)), [transactions, month]);
  const { income, expense } = useMemo(() => sumByType(monthItems), [monthItems]);
  const byCategory = useMemo(() => expensesByCategory(monthItems), [monthItems]);
  const groups = useMemo(() => groupByDate(monthItems), [monthItems]);

  const openForm = (params?: { id?: string; type?: string }) =>
    router.push({ pathname: '/moliya/amal', params });

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: FLOATING_BUTTON_SPACE }]}>
        {/* Balans kartochkasi */}
        <LinearGradient colors={[colors.blue, colors.violet]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.balance}>
          <Text style={styles.balanceLabel}>Umumiy balans</Text>
          <Text style={styles.balanceValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(balance)}
          </Text>
          <View style={styles.quickRow}>
            <Pressable style={styles.quick} onPress={() => openForm({ type: 'daromad' })} accessibilityRole="button">
              <Ionicons name="arrow-down-circle" size={18} color={colors.green} />
              <Text style={styles.quickText}>Daromad</Text>
            </Pressable>
            <Pressable style={styles.quick} onPress={() => openForm({ type: 'xarajat' })} accessibilityRole="button">
              <Ionicons name="arrow-up-circle" size={18} color={colors.red} />
              <Text style={styles.quickText}>Xarajat</Text>
            </Pressable>
          </View>
        </LinearGradient>

        {/* Oy tanlash */}
        <View style={styles.monthRow}>
          <Pressable onPress={() => shiftMonth(-1)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Oldingi oy">
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.monthTitle}>{formatMonthYear(month)}</Text>
          <Pressable
            onPress={() => shiftMonth(1)}
            hitSlop={12}
            disabled={isCurrentMonth}
            accessibilityRole="button"
            accessibilityLabel="Keyingi oy"
          >
            <Ionicons name="chevron-forward" size={22} color={isCurrentMonth ? colors.border : colors.text} />
          </Pressable>
        </View>

        {/* Oylik daromad / xarajat */}
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Daromad</Text>
            <Text style={[styles.statValue, { color: colors.green }]} numberOfLines={1} adjustsFontSizeToFit>
              +{formatNumber(income)}
            </Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Xarajat</Text>
            <Text style={[styles.statValue, { color: colors.red }]} numberOfLines={1} adjustsFontSizeToFit>
              −{formatNumber(expense)}
            </Text>
          </View>
        </View>

        {/* Xarajatlar kategoriyalar bo'yicha */}
        {byCategory.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Xarajatlar taqsimoti</Text>
            {byCategory.map(({ category, total }) => {
              const share = expense ? total / expense : 0;
              return (
                <View key={category.key} style={styles.catRow}>
                  <View style={styles.catHeader}>
                    <Ionicons name={category.icon} size={15} color={colors[category.tone]} />
                    <Text style={styles.catLabel}>{category.label}</Text>
                    <Text style={styles.catValue}>
                      {formatNumber(total)} · {Math.round(share * 100)}%
                    </Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${share * 100}%`, backgroundColor: colors[category.tone] }]} />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Amallar ro'yxati */}
        {groups.length === 0 ? (
          <EmptyState
            icon="wallet-outline"
            title="Bu oyda yozuv yo‘q"
            text="Stipendiya, ovqat, yo‘l kira — barcha kirim-chiqimni yozib boring"
          />
        ) : (
          groups.map((group) => (
            <View key={group.date} style={styles.card}>
              <Text style={styles.dateTitle}>{formatRelativeDate(group.date)}</Text>
              {group.items.map((t) => (
                <TransactionItem key={t.id} transaction={t} onPress={() => openForm({ id: t.id })} />
              ))}
            </View>
          ))
        )}
      </ScrollView>

      <FloatingButton title="Yozuv qo‘shish" onPress={() => openForm()} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { ...readableWidth, padding: spacing.md },
  balance: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  balanceLabel: { color: colors.onAccentMuted, fontSize: 14, fontWeight: '600' },
  balanceValue: { color: colors.onAccent, fontSize: 32, fontWeight: '800', marginTop: 4, marginBottom: spacing.md },
  quickRow: { flexDirection: 'row', gap: spacing.sm },
  quick: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.glass,
    borderRadius: radius.md,
    paddingVertical: 10,
  },
  quickText: { color: colors.onAccent, fontSize: 14, fontWeight: '700' },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  monthTitle: { color: colors.text, fontSize: 17, fontWeight: '700', textTransform: 'capitalize' },
  statsRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  statLabel: { color: colors.textMuted, fontSize: 13, marginBottom: 4 },
  statValue: { fontSize: 18, fontWeight: '800' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: spacing.md },
  catRow: { marginBottom: spacing.md },
  catHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  catLabel: { flex: 1, color: colors.text, fontSize: 14 },
  catValue: { color: colors.textMuted, fontSize: 13 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  dateTitle: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
}));
