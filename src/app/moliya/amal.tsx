// DAROMAD / XARAJAT QO'SHISH yoki TAHRIRLASH.
//   /moliya/amal?type=xarajat → yangi xarajat
//   /moliya/amal?id=abc       → mavjud yozuvni tahrirlash

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { DateField } from '@/components/form/DateField';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { makeStyles, radius, spacing, useColors } from '@/theme';
import { useFinanceStore, useTransaction } from '@/features/finance/store';
import { categoriesFor, type TransactionInput, type TransactionType } from '@/features/finance/types';
import { addDaysISO, todayISO } from '@/lib/dates';
import { confirmAction } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { formatAmountInput, formatNumber, parseAmountInput } from '@/lib/money';
import { closeScreen } from '@/lib/navigation';

export default function TransactionFormScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; type?: string }>();
  const existing = useTransaction(params.id);

  const addTransaction = useFinanceStore((s) => s.addTransaction);
  const updateTransaction = useFinanceStore((s) => s.updateTransaction);
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction);

  const initialType: TransactionType =
    existing?.type ?? (params.type === 'daromad' ? 'daromad' : 'xarajat');

  const [type, setType] = useState<TransactionType>(initialType);
  const [amountText, setAmountText] = useState(existing ? formatNumber(existing.amount) : '');
  const [category, setCategory] = useState(existing?.category ?? categoriesFor(initialType)[0].key);
  const [date, setDate] = useState<string | null>(existing?.date ?? todayISO());
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState<string | null>(null);

  const categories = categoriesFor(type);

  const changeType = (next: TransactionType) => {
    setType(next);
    setCategory(categoriesFor(next)[0].key); // turi o'zgarsa — kategoriya ham mos bo'lishi kerak
    setError(null);
  };

  const handleSave = () => {
    const amount = parseAmountInput(amountText);
    if (amount <= 0) {
      setError('Summani kiriting');
      haptics.error();
      return;
    }
    if (!date) {
      setError('Sanani tanlang');
      haptics.error();
      return;
    }
    const input: TransactionInput = { type, amount, category, date, note: note.trim() };
    if (existing) updateTransaction(existing.id, input);
    else addTransaction(input);
    haptics.success();
    closeScreen(router, '/moliya');
  };

  const handleDelete = async () => {
    if (!existing) return;
    const ok = await confirmAction({
      title: 'Yozuvni o‘chirish',
      message: `${formatNumber(existing.amount)} so‘mlik yozuv o‘chiriladi.`,
      confirmText: 'O‘chirish',
    });
    if (ok) {
      closeScreen(router, '/moliya');
      deleteTransaction(existing.id);
    }
  };

  if (params.id && !existing) {
    return (
      <View style={[styles.container, styles.center]}>
        <Stack.Screen options={{ title: 'Topilmadi' }} />
        <Text style={styles.muted}>Bu yozuv topilmadi yoki o‘chirilgan.</Text>
      </View>
    );
  }

  const accent = type === 'daromad' ? colors.green : colors.red;

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? 'Yozuvni tahrirlash' : 'Yangi yozuv' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.block}>
          <SegmentedControl
            options={[
              { value: 'xarajat', label: 'Xarajat' },
              { value: 'daromad', label: 'Daromad' },
            ]}
            value={type}
            onChange={changeType}
          />
        </View>

        {/* Summa — katta shriftda */}
        <FieldLabel>Summa</FieldLabel>
        <View style={[styles.amountBox, { borderColor: accent + '66' }]}>
          <TextField
            label=""
            value={amountText}
            onChangeText={(v) => {
              setAmountText(formatAmountInput(v));
              setError(null);
            }}
            placeholder="0"
            keyboardType="number-pad"
            autoFocus={!existing}
            style={[styles.amountInput, { color: accent }]}
          />
          <Text style={styles.currency}>so‘m</Text>
        </View>

        <FieldLabel>Kategoriya</FieldLabel>
        <View style={styles.categories}>
          {categories.map((c) => {
            const selected = c.key === category;
            return (
              <Pressable
                key={c.key}
                onPress={() => setCategory(c.key)}
                style={[styles.category, selected && { borderColor: colors[c.tone], backgroundColor: colors[c.tone] + '1F' }]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Ionicons name={c.icon} size={22} color={colors[c.tone]} />
                <Text style={[styles.categoryText, selected && { color: colors.text }]} numberOfLines={1}>
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <DateField
          label="Sana"
          value={date}
          onChange={setDate}
          quickOptions={[
            { label: 'Bugun', value: todayISO() },
            { label: 'Kecha', value: addDaysISO(-1) },
          ]}
        />

        <TextField
          label="Izoh"
          optional
          value={note}
          onChangeText={setNote}
          placeholder={type === 'xarajat' ? 'Masalan, tushlik' : 'Masalan, noyabr stipendiyasi'}
        />

        {error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.red} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button title={existing ? 'O‘zgarishlarni saqlash' : 'Saqlash'} onPress={handleSave} />
        {existing && (
          <Button
            title="Yozuvni o‘chirish"
            icon="trash-outline"
            variant="danger"
            onPress={handleDelete}
            style={{ marginTop: spacing.md }}
          />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  muted: { color: colors.textMuted, fontSize: 15 },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  block: { marginBottom: spacing.md },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  amountInput: {
    fontSize: 30,
    fontWeight: '800',
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  currency: { color: colors.textMuted, fontSize: 16, fontWeight: '600', marginRight: spacing.sm, marginBottom: spacing.md },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  category: {
    width: '23%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  categoryText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  errorBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.red + '1A',
    borderWidth: 1,
    borderColor: colors.red + '55',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: { flex: 1, color: colors.red, fontSize: 14 },
}));
