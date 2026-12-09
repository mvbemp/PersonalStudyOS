// CHEK RASMI → AI o'qiydi → siz tekshirasiz va tuzatasiz → TASDIQLAGANDAN keyin xarajat bo'lib saqlanadi.
// Takrordan himoya: bir xil do'kon + sana + summa bilan chek avval saqlangan bo'lsa — ogohlantiriladi.

import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { DateField } from '@/components/form/DateField';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { Card, Notice, useBlockStyles } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { pickImage, type ChatImage } from '@/features/ai/imageService';
import { readReceipt, type ReceiptDraft } from '@/features/finance/aiFinance';
import { limitWarnings, receiptKey } from '@/features/finance/analytics';
import { useFinanceStore } from '@/features/finance/store';
import { EXPENSE_CATEGORIES } from '@/features/finance/types';
import { addDaysISO, todayISO } from '@/lib/dates';
import { confirmAction } from '@/lib/confirm';
import { showError, showInfo } from '@/lib/dialog';
import { formatAmountInput, formatNumber, isValidAmount, parseAmountInput } from '@/lib/money';
import { closeScreen } from '@/lib/navigation';
import { radius, useColors } from '@/theme';

export default function ReceiptScreen() {
  const b = useBlockStyles();
  const colors = useColors();
  const router = useRouter();
  const [image, setImage] = useState<ChatImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<ReceiptDraft | null>(null);
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [category, setCategory] = useState('ovqat');
  const [date, setDate] = useState<string | null>(todayISO());
  const abort = useRef<AbortController | null>(null);

  const choose = async (source: 'camera' | 'library') => {
    const r = await pickImage(source);
    if (!r.ok) return r.error && showError(r.error);
    setImage(r.image);
    setDraft(null);
    setBusy(true);
    abort.current = new AbortController();
    const res = await readReceipt(r.image, abort.current.signal);
    setBusy(false);
    if (!res.ok) return res.error !== 'Ruxsat berilmadi' && showError(res.error, 'Chek');
    setDraft(res.draft);
    setAmount(formatNumber(res.draft.total));
    setMerchant(res.draft.merchant);
    setCategory(res.draft.category);
    setDate(res.draft.date);
  };

  const save = async () => {
    const total = parseAmountInput(amount);
    if (!isValidAmount(total)) return showError('Summani kiriting');
    if (!date || date > todayISO()) return showError('Sana bugun yoki o‘tgan kun bo‘lsin');
    const key = receiptKey(merchant, date, total);
    const { transactions, budget, addTransaction } = useFinanceStore.getState();
    if (transactions.some((t) => t.receiptKey === key)) {
      const ok = await confirmAction({ title: 'Bu chek avval saqlangan', message: `${merchant || 'Chek'} · ${date} · ${formatNumber(total)} so‘m allaqachon bor. Baribir qo‘shilsinmi?`, confirmText: 'Ha, qo‘shish' });
      if (!ok) return;
    }
    const input = { type: 'xarajat' as const, amount: total, category, date, note: merchant ? `Chek: ${merchant}` : 'Chek', source: 'chek' as const, receiptKey: key };
    const warnings = limitWarnings(transactions, input, budget);
    addTransaction(input);
    closeScreen(router, '/moliya');
    showInfo('Saqlandi', [`${formatNumber(total)} so‘m xarajat yozildi.`, ...warnings].join('\n'));
  };

  return (
    <KeyboardAvoidingView style={b.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={b.content} keyboardShouldPersistTaps="handled">
        <Notice icon="receipt-outline" tone="blue">
          Chekni tekis joyda, yaxshi yorug‘likda suratga oling. AI summani, sanani va do‘konni o‘qiydi — saqlashdan oldin siz tekshirasiz.
        </Notice>
        <View style={b.wrap}>
          {Platform.OS !== 'web' && <Button title="Kamera" icon="camera-outline" onPress={() => choose('camera')} disabled={busy} style={b.flex} />}
          <Button title="Galereya" icon="images-outline" variant="secondary" onPress={() => choose('library')} disabled={busy} style={b.flex} />
        </View>
        {image && <Image source={{ uri: image.uri }} style={{ width: '100%', height: 220, borderRadius: radius.md, backgroundColor: colors.surface }} contentFit="contain" accessibilityLabel="Chek rasmi" />}
        {busy && (
          <Card>
            <View style={b.row}>
              <ActivityIndicator color={colors.violet} />
              <Text style={b.text}>AI chekni o‘qiyapti…</Text>
            </View>
            <Button title="To‘xtatish" icon="stop" variant="secondary" onPress={() => abort.current?.abort()} />
          </Card>
        )}

        {draft && (
          <Card>
            <Text style={b.title}>Tekshiring va tasdiqlang</Text>
            {draft.warnings.map((w) => (
              <Notice key={w} icon="warning-outline" tone="amber">
                {w}
              </Notice>
            ))}
            <TextField label="Summa (so‘m)" value={amount} onChangeText={(v) => setAmount(formatAmountInput(v))} keyboardType="number-pad" />
            <TextField label="Do‘kon" optional value={merchant} onChangeText={setMerchant} />
            <FieldLabel>Kategoriya</FieldLabel>
            <ChipSelect options={EXPENSE_CATEGORIES.map((c) => ({ value: c.key, label: c.label }))} value={category} onChange={setCategory} />
            <DateField label="Sana" value={date} onChange={setDate} quickOptions={[{ label: 'Bugun', value: todayISO() }, { label: 'Kecha', value: addDaysISO(-1) }]} />
            {draft.items.length > 0 && (
              <View style={{ gap: 2 }}>
                <FieldLabel>Mahsulotlar</FieldLabel>
                {draft.items.map((i, k) => (
                  <View key={k} style={b.between}>
                    <Text style={[b.muted, b.flex]} numberOfLines={1}>
                      {i.name}
                    </Text>
                    <Text style={b.muted}>{formatNumber(i.amount)}</Text>
                  </View>
                ))}
              </View>
            )}
            <Button title="Xarajat sifatida saqlash" icon="checkmark" onPress={save} />
          </Card>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
