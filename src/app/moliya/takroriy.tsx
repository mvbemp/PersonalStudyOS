// TAKRORLANUVCHI DAROMAD VA XARAJATLAR — stipendiya, ijara, internet, obuna...
// Kelgan kuni avtomatik yoziladi (bir to'lov ikki marta yozilmaydi). To'xtatish va o'chirish mumkin.

import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { ChipSelect } from '@/components/form/ChipSelect';
import { DateField } from '@/components/form/DateField';
import { FieldLabel, TextField } from '@/components/form/TextField';
import { Card, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { nextOccurrence } from '@/features/finance/analytics';
import { useFinanceStore } from '@/features/finance/store';
import { categoriesFor, FREQUENCIES, getCategory, type Frequency, type TransactionType } from '@/features/finance/types';
import { addDaysISO, formatShortDate, fromISODate, todayISO } from '@/lib/dates';
import { confirmAction } from '@/lib/confirm';
import { showError } from '@/lib/dialog';
import { formatAmountInput, formatNumber, isValidAmount, parseAmountInput } from '@/lib/money';
import { useColors } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

export default function RecurringScreen() {
  const b = useBlockStyles();
  const colors = useColors();
  const { recurring, addRecurring, updateRecurring, deleteRecurring } = useFinanceStore(useShallow((s) => ({ recurring: s.recurring, addRecurring: s.addRecurring, updateRecurring: s.updateRecurring, deleteRecurring: s.deleteRecurring })));
  const today = todayISO();
  const [show, setShow] = useState(recurring.length === 0);
  const [type, setType] = useState<TransactionType>('xarajat');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(categoriesFor('xarajat')[0].key);
  const [note, setNote] = useState('');
  const [frequency, setFrequency] = useState<Frequency>('oylik');
  const [startDate, setStartDate] = useState<string | null>(today);

  const create = () => {
    const v = parseAmountInput(amount);
    if (!isValidAmount(v) || !note.trim()) return showError('Nomi va summasini kiriting');
    if (!startDate) return showError('Boshlanish sanasini tanlang');
    if (startDate < addDaysISO(-60)) return showError('Boshlanish sanasi 60 kundan eski bo‘lmasin (eski to‘lovlarni qo‘lda yozing)');
    addRecurring({ type, amount: v, category, note: note.trim().slice(0, 80), frequency, startDate, endDate: null });
    setAmount('');
    setNote('');
    setShow(false);
  };
  const remove = async (id: string, title: string) => {
    if (await confirmAction({ title: 'O‘chirish', message: `«${title}» takrorlanuvchi to‘lovi o‘chiriladi. Avval yozilgan yozuvlar qoladi.`, confirmText: 'O‘chirish', destructive: true })) deleteRecurring(id);
  };

  const monthly = recurring.filter((r) => r.active).reduce((n, r) => n + (r.type === 'xarajat' ? -1 : 1) * r.amount * ({ kunlik: 30, haftalik: 4, oylik: 1, yillik: 1 / 12 }[r.frequency]), 0);

  return (
    <KeyboardAvoidingView style={b.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={b.content} keyboardShouldPersistTaps="handled">
        {recurring.length > 0 && (
          <Card>
            <Text style={b.muted}>Oylik ta’siri (taxminan)</Text>
            <Text style={[b.title, { color: monthly < 0 ? colors.red : colors.green }]}>
              {monthly < 0 ? '−' : '+'}
              {formatNumber(Math.abs(monthly))} so‘m
            </Text>
          </Card>
        )}
        {show ? (
          <Card>
            <SegmentedControl
              options={[
                { value: 'xarajat', label: 'Xarajat' },
                { value: 'daromad', label: 'Daromad' },
              ]}
              value={type}
              onChange={(t) => {
                setType(t);
                setCategory(categoriesFor(t)[0].key);
              }}
              accessibilityLabel="Turi"
            />
            <TextField label="Nomi" value={note} onChangeText={setNote} placeholder={type === 'xarajat' ? 'Masalan: Internet' : 'Masalan: Stipendiya'} />
            <TextField label="Summa" value={amount} onChangeText={(v) => setAmount(formatAmountInput(v))} keyboardType="number-pad" placeholder="50 000" />
            <FieldLabel>Kategoriya</FieldLabel>
            <ChipSelect options={categoriesFor(type).map((c) => ({ value: c.key, label: c.label }))} value={category} onChange={setCategory} />
            <FieldLabel>Qanchalik tez-tez</FieldLabel>
            <ChipSelect options={FREQUENCIES} value={frequency} onChange={setFrequency} />
            <DateField label="Birinchi to‘lov sanasi" value={startDate} onChange={setStartDate} quickOptions={[{ label: 'Bugun', value: today }, { label: 'Ertaga', value: addDaysISO(1) }]} />
            <Text style={b.muted}>{startDate && startDate <= today ? 'Bugungacha kelgan to‘lovlar darhol yoziladi.' : 'Kelgan kuni avtomatik yoziladi.'}</Text>
            <Button title="Saqlash" icon="checkmark" onPress={create} />
          </Card>
        ) : (
          <Button title="Yangi takrorlanuvchi" icon="add" onPress={() => setShow(true)} />
        )}

        <SectionTitle>Ro‘yxat</SectionTitle>
        {recurring.length === 0 ? (
          <EmptyState icon="repeat-outline" title="Hali yo‘q" text="Stipendiya, ijara, internet — har oy takrorlanadigan to‘lovlarni bir marta kiriting." />
        ) : (
          recurring.map((r) => {
            const cat = getCategory(r.category);
            const next = r.active ? nextOccurrence(r, addDaysISO(1, fromISODate(today))) : null;
            return (
              <Card key={r.id}>
                <View style={b.row}>
                  <Ionicons name={cat.icon} size={20} color={colors[cat.tone]} />
                  <Text style={[b.title, b.flex]} numberOfLines={1}>
                    {r.note}
                  </Text>
                  <Text style={[b.title, { color: r.type === 'daromad' ? colors.green : colors.text }]}>
                    {r.type === 'daromad' ? '+' : '−'}
                    {formatNumber(r.amount)}
                  </Text>
                </View>
                <View style={b.between}>
                  <Text style={[b.muted, b.flex]}>
                    {FREQUENCIES.find((f) => f.value === r.frequency)?.label} · {cat.label}
                    {next ? ` · keyingisi ${formatShortDate(next)}` : r.active ? '' : ' · to‘xtatilgan'}
                  </Text>
                  <Switch value={r.active} onValueChange={(v) => updateRecurring(r.id, { active: v })} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel={`${r.note}: faol`} />
                  <Pressable onPress={() => remove(r.id, r.note)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${r.note}: o‘chirish`}>
                    <Ionicons name="trash-outline" size={18} color={colors.red} />
                  </Pressable>
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
