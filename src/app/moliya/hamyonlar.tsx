// HAMYONLAR VA O'TKAZMALAR — naqd pul, kartalar va boshqa hisoblar; ular orasida o'tkazma.
// Bank hisobiga ulanilmaydi, karta raqami yoki parol so'ralmaydi va saqlanmaydi.
// O'tkazma daromad ham, xarajat ham emas — hisobotlarda ikki marta sanalmaydi.

import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { ChipSelect } from '@/components/form/ChipSelect';
import { DateField } from '@/components/form/DateField';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { Card, Notice, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { useFinanceStore } from '@/features/finance/store';
import { DEFAULT_WALLET_ID, WALLET_KINDS, type WalletKind } from '@/features/finance/types';
import { totalBalance, validateTransfer, walletBalances } from '@/features/finance/wallets';
import { confirmAction } from '@/lib/confirm';
import { addDaysISO, formatShortDate, todayISO } from '@/lib/dates';
import { showInfo } from '@/lib/dialog';
import { haptics } from '@/lib/haptics';
import { formatAmountInput, formatMoney, parseAmountInput } from '@/lib/money';
import { MIN_TOUCH, makeStyles, numeric, spacing, typography, useColors } from '@/theme';

export default function WalletsScreen() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const f = useFinanceStore(
    useShallow((x) => ({ wallets: x.wallets, transfers: x.transfers, transactions: x.transactions, addWallet: x.addWallet, updateWallet: x.updateWallet, deleteWallet: x.deleteWallet, addTransfer: x.addTransfer, deleteTransfer: x.deleteTransfer })),
  );
  const balances = useMemo(() => walletBalances(f.wallets, f.transactions, f.transfers), [f.wallets, f.transactions, f.transfers]);
  const total = useMemo(() => totalBalance(f.wallets, f.transactions, f.transfers), [f.wallets, f.transactions, f.transfers]);
  const active = f.wallets.filter((w) => !w.archived);
  const nameOf = (id: string) => f.wallets.find((w) => w.id === id)?.name ?? '—';

  // Yangi hamyon
  const [name, setName] = useState('');
  const [kind, setKind] = useState<WalletKind>('karta');
  const [initial, setInitial] = useState('');
  const [wError, setWError] = useState<string | null>(null);
  // O'tkazma
  const [from, setFrom] = useState(active[0]?.id ?? DEFAULT_WALLET_ID);
  const [to, setTo] = useState(active[1]?.id ?? DEFAULT_WALLET_ID);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState<string | null>(todayISO());
  const [note, setNote] = useState('');
  const [tError, setTError] = useState<string | null>(null);

  const createWallet = () => {
    if (!name.trim()) return setWError('Nomini yozing (masalan: Uzcard, Humo, Naqd)');
    const id = f.addWallet({ name, kind, initialBalance: parseAmountInput(initial) });
    if (!id) return setWError('Bunday nomli hamyon bor');
    haptics.success();
    setName('');
    setInitial('');
    setWError(null);
  };

  const transfer = () => {
    const amt = parseAmountInput(amount);
    const err = validateTransfer({ from, to, amount: amt }, f.wallets) ?? (date ? null : 'Sanani tanlang');
    if (err) return setTError(err);
    f.addTransfer({ from, to, amount: amt, date: date!, note });
    haptics.success();
    setAmount('');
    setNote('');
    setTError(null);
  };

  const removeWallet = async (id: string, wname: string) => {
    const ok = await confirmAction({ title: 'Hamyonni o‘chirish', message: `«${wname}» o‘chiriladi.`, confirmText: 'O‘chirish', destructive: true });
    if (!ok) return;
    if (!f.deleteWallet(id)) {
      f.updateWallet(id, { archived: true });
      showInfo('Arxivlandi', 'Bu hamyonda yozuvlar bor — o‘chirilmadi, arxivga olindi (tarix saqlanadi).');
    }
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Card>
        <Text style={s.muted}>Jami (hamma hamyonlar)</Text>
        <Text style={styles.total}>{formatMoney(total)}</Text>
      </Card>
      {f.wallets.map((w) => {
        const meta = WALLET_KINDS.find((k) => k.value === w.kind)!;
        const b = balances.get(w.id) ?? 0;
        return (
          <Card key={w.id} style={w.archived ? { opacity: 0.55 } : undefined}>
            <View style={s.row}>
              <Ionicons name={meta.icon} size={22} color={colors.blue} />
              <View style={s.flex}>
                <Text style={s.title}>
                  {w.name}
                  {w.archived ? ' (arxiv)' : ''}
                </Text>
                <Text style={s.muted}>{meta.label}</Text>
              </View>
              <Text style={[styles.amount, b < 0 && { color: colors.red }]}>{formatMoney(b)}</Text>
              {w.id !== DEFAULT_WALLET_ID ? (
                <Pressable
                  onPress={() => (w.archived ? f.updateWallet(w.id, { archived: false }) : removeWallet(w.id, w.name))}
                  style={styles.icon}
                  accessibilityRole="button"
                  accessibilityLabel={w.archived ? `${w.name}ni arxivdan chiqarish` : `${w.name}ni o‘chirish`}
                >
                  <Ionicons name={w.archived ? 'arrow-undo-outline' : 'trash-outline'} size={18} color={w.archived ? colors.blue : colors.red} />
                </Pressable>
              ) : null}
            </View>
          </Card>
        );
      })}

      <SectionTitle>Yangi hamyon</SectionTitle>
      <Card>
        <TextField label="Nomi" value={name} onChangeText={setName} placeholder="Masalan: Uzcard, Humo, Naqd dollar" maxLength={40} />
        <ChipSelect options={WALLET_KINDS.map((k) => ({ value: k.value, label: k.label }))} value={kind} onChange={setKind} />
        <TextField label="Hozirgi qoldiq (so‘m)" optional value={initial} onChangeText={(t) => setInitial(formatAmountInput(t))} keyboardType="number-pad" placeholder="0" />
        {wError ? <Text style={s.error}>{wError}</Text> : null}
        <Button title="Hamyon qo‘shish" icon="add" onPress={createWallet} />
        <Text style={s.muted}>Bank hisobiga ulanilmaydi — karta raqami va parol kerak emas, ularni hech qayerga yozmang.</Text>
      </Card>

      {active.length > 1 ? (
        <>
          <SectionTitle>O‘tkazma</SectionTitle>
          <Card>
            <FieldLabel>Qayerdan</FieldLabel>
            <ChipSelect options={active.map((w) => ({ value: w.id, label: w.name }))} value={from} onChange={setFrom} />
            <FieldLabel>Qayerga</FieldLabel>
            <ChipSelect options={active.map((w) => ({ value: w.id, label: w.name }))} value={to} onChange={setTo} />
            <TextField label="Summa (so‘m)" value={amount} onChangeText={(t) => setAmount(formatAmountInput(t))} keyboardType="number-pad" placeholder="0" />
            <DateField label="Sana" value={date} onChange={setDate} quickOptions={[{ label: 'Bugun', value: todayISO() }, { label: 'Kecha', value: addDaysISO(-1) }]} />
            <TextField label="Izoh" optional value={note} onChangeText={setNote} placeholder="Masalan: kartadan naqdlash" maxLength={200} />
            {tError ? <Text style={s.error}>{tError}</Text> : null}
            <Button title="O‘tkazish" icon="swap-horizontal" onPress={transfer} />
          </Card>
        </>
      ) : (
        <Notice tone="blue">O‘tkazma qilish uchun kamida 2 ta hamyon qo‘shing.</Notice>
      )}

      {f.transfers.length ? (
        <>
          <SectionTitle>O‘tkazmalar tarixi</SectionTitle>
          <Card>
            {[...f.transfers]
              .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
              .slice(0, 30)
              .map((t) => (
                <View key={t.id} style={s.row}>
                  <Ionicons name="swap-horizontal" size={18} color={colors.violet} />
                  <View style={s.flex}>
                    <Text style={s.text}>
                      {nameOf(t.from)} → {nameOf(t.to)}
                    </Text>
                    <Text style={s.muted}>{[formatShortDate(t.date), t.note].filter(Boolean).join(' · ')}</Text>
                  </View>
                  <Text style={styles.amount}>{formatMoney(t.amount)}</Text>
                  <Pressable onPress={() => f.deleteTransfer(t.id)} style={styles.icon} accessibilityRole="button" accessibilityLabel="O‘tkazmani o‘chirish">
                    <Ionicons name="close" size={18} color={colors.textMuted} />
                  </Pressable>
                </View>
              ))}
          </Card>
          <Text style={s.muted}>O‘tkazmalar daromad/xarajat hisobotlariga kirmaydi — umumiy balans o‘zgarmaydi.</Text>
        </>
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  total: { ...typography.title1, ...numeric, color: colors.text },
  amount: { ...typography.headline, color: colors.text },
  icon: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', marginRight: -spacing.sm },
}));
