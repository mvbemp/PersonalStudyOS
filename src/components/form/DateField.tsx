// SANA TANLASH maydoni.
// Tepada tezkor tugmalar (masalan "Bugun", "Ertaga"), pastida qo'lda yozish: "28.11.2026".
// Foydalanuvchi faqat raqam yozadi — nuqtalar o'zi qo'yiladi.
//
// value — "2026-11-28" ko'rinishida yoki null (sana tanlanmagan)

import { useState } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { makeStyles, spacing, textSize } from '@/theme';
import { displayToISO, isoToDisplay } from '@/lib/dates';
import { ChipSelect } from './ChipSelect';
import { FieldLabel, TextField } from './TextField';

export type QuickDate = { label: string; value: string | null };

type Props = {
  label: string;
  value: string | null;
  onChange: (iso: string | null) => void;
  quickOptions: QuickDate[];
};

function maskDateInput(text: string): string {
  const d = text.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}.${d.slice(2)}`;
  return `${d.slice(0, 2)}.${d.slice(2, 4)}.${d.slice(4)}`;
}

const NONE = '__none__'; // ChipSelect null qabul qilmaydi, shuning uchun maxsus belgi

export function DateField({ label, value, onChange, quickOptions }: Props) {
  const styles = useStyles();
  const [text, setText] = useState(value ? isoToDisplay(value) : '');

  // Tashqaridan (tezkor tugma orqali) o'zgarsa — matnni ham yangilaymiz.
  // (React tavsiyasi: useEffect o'rniga render paytida oldingi qiymat bilan solishtirish)
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setText(value ? isoToDisplay(value) : '');
  }

  const matched = quickOptions.find((o) => o.value === value);
  const chips = quickOptions.map((o) => ({ value: o.value ?? NONE, label: o.label }));

  const handleText = (raw: string) => {
    const masked = maskDateInput(raw);
    setText(masked);
    if (masked.length === 10) {
      const iso = displayToISO(masked);
      if (iso) onChange(iso);
    }
  };

  const invalid = text.length === 10 && !displayToISO(text);

  return (
    <View style={styles.field}>
      <FieldLabel>{label}</FieldLabel>
      <ChipSelect
        options={chips}
        value={matched ? (matched.value ?? NONE) : ''}
        onChange={(v) => onChange(v === NONE ? null : v)}
      />
      <View style={{ height: spacing.sm }} />
      <TextField
        label="Yoki sanani yozing"
        value={text}
        onChangeText={handleText}
        placeholder="KK.OO.YYYY"
        keyboardType="number-pad"
        maxLength={10}
      />
      {invalid && <Text style={styles.error}>Bunday sana yo‘q. Masalan: 05.12.2026</Text>}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  field: {
    marginBottom: spacing.sm,
  },
  error: {
    color: colors.red,
    fontSize: textSize.caption,
    marginTop: -spacing.sm,
    marginBottom: spacing.sm,
  },
}));
