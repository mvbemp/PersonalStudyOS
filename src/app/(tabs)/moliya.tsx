// SMART FINANCE 2.0 — balans, ogohlantirishlar, kun/hafta/oy/yil hisoboti, grafiklar va vositalar.

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Card, SectionTitle } from '@/components/ui/Blocks';
import { FLOATING_BUTTON_SPACE, FloatingButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { IconName } from '@/constants/modules';
import { budgetStatus, byCategory, debtSummary, goalSaved, inRange, periodFor, PERIODS, seriesFor, totals, type PeriodKind } from '@/features/finance/analytics';
import { BarChart, DonutChart } from '@/features/finance/components/Charts';
import { TransactionItem } from '@/features/finance/components/TransactionItem';
import { useFinanceStore } from '@/features/finance/store';
import { groupByDate } from '@/features/finance/utils';
import { totalBalance } from '@/features/finance/wallets';
import { formatRelativeDate, todayISO } from '@/lib/dates';
import { formatMoney, formatNumber } from '@/lib/money';
import { makeStyles, numeric, radius, readableWidth, spacing, textSize, typography, useColors, type Tone } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

const TOOLS: { icon: IconName; tone: Tone; label: string; route: string }[] = [
  { icon: 'pie-chart-outline', tone: 'blue', label: 'Byudjet va limitlar', route: '/moliya/byudjet' },
  { icon: 'trophy-outline', tone: 'green', label: 'Jamg‘arma', route: '/moliya/jamgarma' },
  { icon: 'people-outline', tone: 'amber', label: 'Qarzlar', route: '/moliya/qarzlar' },
  { icon: 'repeat-outline', tone: 'violet', label: 'Takroriy', route: '/moliya/takroriy' },
  { icon: 'calendar-outline', tone: 'cyan', label: 'Kalendar', route: '/moliya/kalendar' },
  { icon: 'search-outline', tone: 'pink', label: 'Qidiruv va CSV', route: '/moliya/qidiruv' },
  { icon: 'card-outline', tone: 'blue', label: 'Hamyonlar va o‘tkazma', route: '/moliya/hamyonlar' },
  { icon: 'trending-up-outline', tone: 'violet', label: 'Prognoz va obunalar', route: '/moliya/prognoz' },
];

export default function FinanceScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { transactions, budget, goals, debts, wallets, transfers } = useFinanceStore(
    useShallow((s) => ({ transactions: s.transactions, budget: s.budget, goals: s.goals, debts: s.debts, wallets: s.wallets, transfers: s.transfers })),
  );
  const today = todayISO();
  const [kind, setKind] = useState<PeriodKind>('oy');
  const [shift, setShift] = useState(0);

  const period = useMemo(() => periodFor(kind, today, shift), [kind, today, shift]);
  const items = useMemo(() => transactions.filter((t) => inRange(t, period.from, period.to)), [transactions, period]);
  const sum = useMemo(() => totals(items), [items]);
  const series = useMemo(() => seriesFor(transactions, period), [transactions, period]);
  const cats = useMemo(() => byCategory(items), [items]);
  const groups = useMemo(() => groupByDate(items).slice(0, 10), [items]);
  // Hamyonlarning boshlang'ich qoldig'i bilan; o'tkazmalar umumiy balansni o'zgartirmaydi
  const balance = useMemo(() => totalBalance(wallets, transactions, transfers), [wallets, transactions, transfers]);
  const activeWallets = wallets.filter((w) => !w.archived).length;
  const saved = useMemo(() => goals.reduce((n, g) => n + goalSaved(g), 0), [goals]);
  const status = useMemo(() => budgetStatus(transactions, budget, today.slice(0, 7)), [transactions, budget, today]);
  const warnings = [status.total, ...status.categories].filter((s) => s && s.level !== 'normal');
  const debt = useMemo(() => debtSummary(debts, today), [debts, today]);

  const go = (route: string, params?: Record<string, string>) => router.push(params ? ({ pathname: route, params } as never) : (route as never));
  const changeKind = (k: PeriodKind) => {
    setKind(k);
    setShift(0);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: FLOATING_BUTTON_SPACE }]}>
        {/* Balans */}
        <LinearGradient colors={[colors.blue, colors.violet]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.balance}>
          <Text style={styles.balanceLabel}>Umumiy balans{activeWallets > 1 ? ` · ${activeWallets} ta hamyon` : ''}</Text>
          <Text style={styles.balanceValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(balance)}
          </Text>
          {(saved > 0 || debt.iOwe > 0 || debt.owedToMe > 0) && (
            <Text style={styles.balanceSub}>
              {[saved ? `Jamg‘armada: ${formatNumber(saved)}` : null, debt.owedToMe ? `Sizga qarz: ${formatNumber(debt.owedToMe)}` : null, debt.iOwe ? `Qarzingiz: ${formatNumber(debt.iOwe)}` : null].filter(Boolean).join(' · ')}
            </Text>
          )}
          <View style={styles.quickRow}>
            <Pressable style={styles.quick} onPress={() => go('/moliya/amal', { type: 'daromad' })} accessibilityRole="button" accessibilityLabel="Daromad qo‘shish">
              <Ionicons name="arrow-down-circle" size={18} color={colors.green} />
              <Text style={styles.quickText}>Daromad</Text>
            </Pressable>
            <Pressable style={styles.quick} onPress={() => go('/moliya/amal', { type: 'xarajat' })} accessibilityRole="button" accessibilityLabel="Xarajat qo‘shish">
              <Ionicons name="arrow-up-circle" size={18} color={colors.red} />
              <Text style={styles.quickText}>Xarajat</Text>
            </Pressable>
            <Pressable style={styles.quick} onPress={() => go('/moliya/chek')} accessibilityRole="button" accessibilityLabel="Chek rasmini AI bilan o‘qish">
              <Ionicons name="receipt-outline" size={18} color={colors.onAccent} />
              <Text style={styles.quickText}>Chek</Text>
            </Pressable>
          </View>
        </LinearGradient>

        {/* Limit ogohlantirishlari */}
        {warnings.map((w) => (
          <Pressable key={w!.key} onPress={() => go('/moliya/byudjet')} style={[styles.warn, { borderColor: (w!.level === 'oshdi' ? colors.red : colors.amber) + '88' }]} accessibilityRole="button">
            <Ionicons name={w!.level === 'oshdi' ? 'alert-circle' : 'warning-outline'} size={18} color={w!.level === 'oshdi' ? colors.red : colors.amber} />
            <Text style={styles.warnText}>
              {w!.label}: {w!.level === 'oshdi' ? `limit ${formatNumber(-w!.left)} so‘mga oshdi` : `${Math.round(w!.ratio * 100)}% ishlatildi, ${formatNumber(w!.left)} so‘m qoldi`}
            </Text>
          </Pressable>
        ))}

        {/* Davr */}
        <SegmentedControl options={PERIODS} value={kind} onChange={changeKind} accessibilityLabel="Hisobot davri" />
        <View style={styles.periodRow}>
          <Pressable onPress={() => setShift((x) => x - 1)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Oldingi davr">
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.periodTitle}>{period.label}</Text>
          <Pressable onPress={() => setShift((x) => x + 1)} disabled={shift >= 0} hitSlop={12} accessibilityRole="button" accessibilityLabel="Keyingi davr">
            <Ionicons name="chevron-forward" size={22} color={shift >= 0 ? colors.border : colors.text} />
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          {[
            { label: 'Daromad', value: `+${formatNumber(sum.income)}`, color: colors.green },
            { label: 'Xarajat', value: `−${formatNumber(sum.expense)}`, color: colors.red },
            { label: 'Sof', value: `${sum.net < 0 ? '−' : '+'}${formatNumber(Math.abs(sum.net))}`, color: sum.net < 0 ? colors.red : colors.text },
          ].map((x) => (
            <View key={x.label} style={styles.stat}>
              <Text style={styles.statLabel}>{x.label}</Text>
              <Text style={[styles.statValue, { color: x.color }]} numberOfLines={1} adjustsFontSizeToFit>
                {x.value}
              </Text>
            </View>
          ))}
        </View>

        {kind !== 'kun' && (sum.income > 0 || sum.expense > 0) && (
          <Card>
            <Text style={styles.cardTitle}>Dinamika</Text>
            <BarChart points={series} />
          </Card>
        )}
        {cats.length > 0 && (
          <Card>
            <Text style={styles.cardTitle}>Xarajatlar taqsimoti</Text>
            <DonutChart total={sum.expense} slices={cats.map((c) => ({ key: c.category.key, label: c.category.label, amount: c.amount, tone: c.category.tone }))} />
          </Card>
        )}

        {/* Vositalar */}
        <SectionTitle>Vositalar</SectionTitle>
        <View style={styles.tools}>
          {TOOLS.map((t) => (
            <Pressable key={t.route} onPress={() => go(t.route)} style={({ pressed }) => [styles.tool, pressed && { opacity: 0.7 }]} accessibilityRole="button" accessibilityLabel={t.label}>
              <Ionicons name={t.icon} size={22} color={colors[t.tone]} />
              <Text style={styles.toolText} numberOfLines={2}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => go('/moliya/tahlil')} accessibilityRole="button" accessibilityLabel="AI moliyaviy tahlil va tavsiyalar">
          <LinearGradient colors={[colors.violet, colors.blue]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.aiCard}>
            <Ionicons name="sparkles" size={22} color={colors.onAccent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.aiTitle}>AI tahlil va tavsiyalar</Text>
              <Text style={styles.aiText}>Oylik tahlil, tejash maslahatlari, avtomatik kategoriyalash</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.onAccent} />
          </LinearGradient>
        </Pressable>

        {/* Yozuvlar */}
        <SectionTitle right={items.length > 0 ? <Text style={styles.link} onPress={() => go('/moliya/qidiruv', { from: period.from, to: period.to })}>Hammasi ({items.length})</Text> : undefined}>
          Yozuvlar
        </SectionTitle>
        {groups.length === 0 ? (
          <EmptyState icon="wallet-outline" title="Bu davrda yozuv yo‘q" text="Stipendiya, ovqat, yo‘l kira — barcha kirim-chiqimni yozib boring yoki chek rasmini yuboring" />
        ) : (
          groups.map((group) => (
            <View key={group.date} style={styles.card}>
              <Text style={styles.dateTitle}>{formatRelativeDate(group.date)}</Text>
              {group.items.map((t) => (
                <TransactionItem key={t.id} transaction={t} onPress={() => go('/moliya/amal', { id: t.id })} />
              ))}
            </View>
          ))
        )}
      </ScrollView>

      <FloatingButton title="Yozuv qo‘shish" onPress={() => go('/moliya/amal')} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { ...readableWidth, padding: spacing.md, gap: spacing.md },
  balance: { borderRadius: radius.xl, padding: spacing.lg },
  balanceLabel: { color: colors.onAccentMuted, fontSize: textSize.subhead, fontWeight: '600' },
  balanceValue: { ...typography.largeTitle, ...numeric, color: colors.onAccent, marginTop: 4 },
  balanceSub: { color: colors.onAccentMuted, fontSize: textSize.caption, marginTop: 4 },
  quickRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  quick: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.glass, borderRadius: radius.md, minHeight: 44 },
  quickText: { color: colors.onAccent, fontSize: textSize.subhead, fontWeight: '700' },
  warn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, backgroundColor: colors.surface },
  warnText: { ...typography.footnote, color: colors.text, flex: 1 },
  periodRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xs },
  periodTitle: { ...typography.headline, color: colors.text },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, minWidth: 0, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingVertical: spacing.md, paddingHorizontal: spacing.sm },
  statLabel: { color: colors.textMuted, fontSize: textSize.footnote, marginBottom: 4 },
  statValue: { fontSize: textSize.callout, fontWeight: '800', ...numeric },
  cardTitle: { ...typography.headline, color: colors.text },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tool: { width: '31.5%', flexGrow: 1, minHeight: 84, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.sm, alignItems: 'center', justifyContent: 'center', gap: 6 },
  toolText: { ...typography.caption, color: colors.text, textAlign: 'center' },
  aiCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.lg, padding: spacing.md },
  aiTitle: { ...typography.headline, color: colors.onAccent },
  aiText: { ...typography.footnote, color: colors.onAccentMuted, marginTop: 2 },
  link: { ...typography.footnote, fontWeight: '700', color: colors.blue },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  dateTitle: { color: colors.textMuted, fontSize: textSize.footnote, fontWeight: '600', marginBottom: 4 },
}));
