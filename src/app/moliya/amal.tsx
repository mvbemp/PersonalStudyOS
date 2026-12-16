// DAROMAD / XARAJAT QO'SHISH yoki TAHRIRLASH.
//   /moliya/amal?type=xarajat → yangi xarajat
//   /moliya/amal?id=abc       → mavjud yozuvni tahrirlash
// Himoyalar: summa butun va chegarada; 10 daqiqa ichidagi bir xil yozuv — tasdiq so'raladi;
// saqlangandan keyin byudjet limitiga yaqinlashsa — ogohlantirish.

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ChipSelect } from '@/components/form/ChipSelect';
import { DateField } from '@/components/form/DateField';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { FormFooter } from '@/components/ui/FormFooter';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';
import { ensureFinanceConsent, aiCategorize, guessCategory } from '@/features/finance/aiFinance';
import { findDuplicate, limitWarnings } from '@/features/finance/analytics';
import { useFinanceStore, useTransaction } from '@/features/finance/store';
import { categoriesFor, DEFAULT_WALLET_ID, type TransactionInput, type TransactionType } from '@/features/finance/types';
import { addDaysISO, todayISO } from '@/lib/dates';
import { confirmAction } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { showInfo } from '@/lib/dialog';
import { formatAmountInput, formatNumber, isValidAmount, MAX_AMOUNT, parseAmountInput } from '@/lib/money';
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
  const wallets = useFinanceStore((s) => s.wallets);
  const activeWallets = wallets.filter((w) => !w.archived || w.id === existing?.walletId);
  const [walletId, setWalletId] = useState(existing?.walletId ?? DEFAULT_WALLET_ID);
  const [error, setError] = useState<string | null>(null);
  const [categoryTouched, setCategoryTouched] = useState(Boolean(existing));
  const [aiBusy, setAiBusy] = useState(false);

  const categories = categoriesFor(type);

  const changeType = (next: TransactionType) => {
    setType(next);
    setCategory(guessCategory(note, next) ?? categoriesFor(next)[0].key); // turi o'zgarsa — kategoriya ham mos bo'lishi kerak
    setCategoryTouched(false);
    setError(null);
  };

  // Izohga qarab kategoriya (telefonda, AI'siz) — foydalanuvchi o'zi tanlamagan bo'lsa
  const changeNote = (v: string) => {
    setNote(v);
    if (!categoryTouched) {
      const guess = guessCategory(v, type);
      if (guess) setCategory(guess);
    }
  };

  const askAi = async () => {
    if (!note.trim()) return setError('AI kategoriyalashi uchun izoh yozing');
    if (!(await ensureFinanceConsent())) return;
    setAiBusy(true);
    const r = await aiCategorize([{ id: 'x', note, amount: parseAmountInput(amountText), type }]);
    setAiBusy(false);
    if (r.ok && r.results.x) {
      setCategory(r.results.x);
      setCategoryTouched(true);
    } else if (!r.ok) setError(r.error);
    else setError('AI kategoriyani aniqlay olmadi');
  };

  const handleSave = async () => {
    const amount = parseAmountInput(amountText);
    if (!isValidAmount(amount)) {
      setError(amount > MAX_AMOUNT ? 'Summa juda katta' : 'Summani kiriting');
      haptics.error();
      return;
    }
    if (!date) {
      setError('Sanani tanlang');
      haptics.error();
      return;
    }
    const input: TransactionInput = {
      type,
      amount,
      category,
      date,
      note: note.trim(),
      ...(existing ? {} : { source: 'qolda' as const }),
      // «Asosiy hamyon» — maydonsiz (eski yozuvlar bilan bir xil)
      ...(walletId !== DEFAULT_WALLET_ID ? { walletId } : existing?.walletId ? { walletId: undefined } : {}),
    };
    const { transactions, budget } = useFinanceStore.getState();
    if (!existing) {
      const dup = findDuplicate(transactions, input, Date.now());
      if (dup) {
        const ok = await confirmAction({
          title: 'Takror yozuvga o‘xshaydi',
          message: `${formatNumber(amount)} so‘mlik xuddi shunday yozuv yaqinda qo‘shilgan. Yana qo‘shilsinmi?`,
          confirmText: 'Ha, qo‘shish',
        });
        if (!ok) return;
      }
    }
    const others = existing ? transactions.filter((t) => t.id !== existing.id) : transactions;
    const warnings = limitWarnings(others, input, budget);
    if (existing) updateTransaction(existing.id, input);
    else addTransaction(input);
    haptics.success();
    closeScreen(router, '/moliya');
    if (warnings.length) showInfo('Byudjet ogohlantirishi', warnings.join('\n'));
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
            containerStyle={styles.amountField}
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
                onPress={() => {
                  setCategory(c.key);
                  setCategoryTouched(true);
                }}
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

        {activeWallets.length > 1 ? (
          <>
            <FieldLabel>Hamyon</FieldLabel>
            <ChipSelect options={activeWallets.map((w) => ({ value: w.id, label: w.name }))} value={walletId} onChange={setWalletId} />
          </>
        ) : null}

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
          onChangeText={changeNote}
          placeholder={type === 'xarajat' ? 'Masalan, tushlik' : 'Masalan, noyabr stipendiyasi'}
        />
        {note.trim().length > 2 && (
          <Pressable onPress={askAi} disabled={aiBusy} style={styles.aiLink} accessibilityRole="button" accessibilityLabel="Kategoriyani AI aniqlasin">
            <Ionicons name="sparkles-outline" size={14} color={colors.violet} />
            <Text style={[styles.aiLinkText, { color: colors.violet }]}>{aiBusy ? 'AI aniqlayapti…' : 'Kategoriyani AI aniqlasin'}</Text>
          </Pressable>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.red} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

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
      <FormFooter>
        <Button title={existing ? 'O‘zgarishlarni saqlash' : 'Saqlash'} onPress={handleSave} />
      </FormFooter>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  muted: { color: colors.textMuted, fontSize: textSize.callout },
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
  amountField: { flex: 1 },
  amountInput: {
    fontSize: textSize.title1,
    fontWeight: '800',
    borderWidth: 0,
    backgroundColor: 'transparent',
    // brauzerda (Mini App) ramka ichida ikkinchi ko'k ramka chiqmasin — tashqi ramka yetarli
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  currency: { color: colors.textMuted, fontSize: textSize.body, fontWeight: '600', marginRight: spacing.sm, marginBottom: spacing.md },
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
  aiLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -spacing.sm, marginBottom: spacing.md, minHeight: 32 },
  aiLinkText: { fontSize: textSize.footnote, fontWeight: '700' },
  categoryText: { color: colors.textMuted, fontSize: textSize.caption, fontWeight: '600' },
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
  errorText: { flex: 1, color: colors.red, fontSize: textSize.subhead },
}));
