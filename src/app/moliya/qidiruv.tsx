// QIDIRUV, FILTR VA CSV EKSPORT.
//   ?from=YYYY-MM-DD&to=YYYY-MM-DD — davr oldindan tanlangan (Moliya ekranidan)

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { DateField } from '@/components/form/DateField';
import { FieldLabel } from '@/components/form/TextField';
import { Card, useBlockStyles } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { filterTransactions, totals, type TxFilter } from '@/features/finance/analytics';
import { TransactionItem } from '@/features/finance/components/TransactionItem';
import { exportTransactionsCsv } from '@/features/finance/exportCsv';
import { useFinanceStore } from '@/features/finance/store';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/features/finance/types';
import { addDaysISO, todayISO } from '@/lib/dates';
import { showError } from '@/lib/dialog';
import { formatAmountInput, formatNumber, parseAmountInput } from '@/lib/money';
import { makeStyles, radius, spacing, typography, useColors } from '@/theme';

const PAGE = 50;

export default function FinanceSearchScreen() {
  const b = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string; to?: string }>();
  const transactions = useFinanceStore((s) => s.transactions);
  const [query, setQuery] = useState('');
  const [type, setType] = useState<'all' | 'xarajat' | 'daromad'>('all');
  const [category, setCategory] = useState('all');
  const [from, setFrom] = useState<string | null>(params.from ?? null);
  const [to, setTo] = useState<string | null>(params.to ?? null);
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [filters, setFilters] = useState(Boolean(params.from));
  const [limit, setLimit] = useState(PAGE);

  const result = useMemo(() => {
    const filter: TxFilter = { query, type, categories: category === 'all' ? [] : [category], from, to, min: parseAmountInput(min) || null, max: parseAmountInput(max) || null };
    return filterTransactions(transactions, filter);
  }, [transactions, query, type, category, from, to, min, max]);
  const sum = totals(result);
  const cats = type === 'daromad' ? INCOME_CATEGORIES : type === 'xarajat' ? EXPENSE_CATEGORIES : [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

  const exportCsv = async () => {
    try {
      await exportTransactionsCsv(result);
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Eksport qilib bo‘lmadi');
    }
  };

  return (
    <ScrollView style={b.container} contentContainerStyle={b.content} keyboardShouldPersistTaps="handled">
      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Izoh, kategoriya yoki summa…" placeholderTextColor={colors.textMuted + '99'} style={styles.input} accessibilityLabel="Moliyadan qidirish" />
        <Pressable onPress={() => setFilters((v) => !v)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Filtrlar">
          <Ionicons name={filters ? 'options' : 'options-outline'} size={20} color={filters ? colors.blue : colors.textMuted} />
        </Pressable>
      </View>

      {filters && (
        <Card>
          <ChipSelect
            options={[
              { value: 'all', label: 'Hammasi' },
              { value: 'xarajat', label: 'Xarajat' },
              { value: 'daromad', label: 'Daromad' },
            ]}
            value={type}
            onChange={(v) => {
              setType(v);
              setCategory('all');
            }}
          />
          <FieldLabel>Kategoriya</FieldLabel>
          <ChipSelect options={[{ value: 'all', label: 'Barchasi' }, ...cats.map((c) => ({ value: c.key, label: c.label }))]} value={category} onChange={setCategory} />
          <DateField label="Dan" value={from} onChange={setFrom} quickOptions={[{ label: 'Cheksiz', value: null }, { label: '7 kun', value: addDaysISO(-7) }, { label: '30 kun', value: addDaysISO(-30) }]} />
          <DateField label="Gacha" value={to} onChange={setTo} quickOptions={[{ label: 'Cheksiz', value: null }, { label: 'Bugun', value: todayISO() }]} />
          <View style={b.row}>
            <TextInput value={min} onChangeText={(v) => setMin(formatAmountInput(v))} placeholder="min so‘m" keyboardType="number-pad" placeholderTextColor={colors.textMuted + '99'} style={[styles.box, b.flex]} accessibilityLabel="Minimal summa" />
            <TextInput value={max} onChangeText={(v) => setMax(formatAmountInput(v))} placeholder="max so‘m" keyboardType="number-pad" placeholderTextColor={colors.textMuted + '99'} style={[styles.box, b.flex]} accessibilityLabel="Maksimal summa" />
          </View>
        </Card>
      )}

      <Card>
        <Text style={b.text}>
          {result.length} ta yozuv · <Text style={{ color: colors.green }}>+{formatNumber(sum.income)}</Text> · <Text style={{ color: colors.red }}>−{formatNumber(sum.expense)}</Text>
        </Text>
        <Button title="CSV ga eksport" icon="download-outline" variant="secondary" onPress={exportCsv} disabled={!result.length} />
        <Text style={b.muted}>CSV fayl Excel va Google Sheets’da ochiladi. Faqat ko‘rsatilgan (filtrlangan) yozuvlar eksport qilinadi.</Text>
      </Card>

      {result.length === 0 ? (
        <EmptyState icon="search-outline" title="Hech narsa topilmadi" />
      ) : (
        <Card>
          {result.slice(0, limit).map((t) => (
            <View key={t.id}>
              <Text style={styles.date}>{t.date}</Text>
              <TransactionItem transaction={t} onPress={() => router.push({ pathname: '/moliya/amal', params: { id: t.id } })} />
            </View>
          ))}
          {result.length > limit && <Button title={`Yana ${Math.min(PAGE, result.length - limit)} ta`} variant="secondary" onPress={() => setLimit((l) => l + PAGE)} />}
        </Card>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  search: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48, paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  input: { flex: 1, color: colors.text, ...typography.callout, paddingVertical: 10 },
  box: { minHeight: 44, backgroundColor: colors.surfaceLight, borderRadius: radius.md, paddingHorizontal: spacing.md, color: colors.text, ...typography.callout },
  date: { ...typography.caption, color: colors.textMuted, marginTop: 6 },
}));
