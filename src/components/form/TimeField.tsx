// Vaqt kiritish maydoni ("08:30").
// Foydalanuvchi faqat raqam yozadi — ikki nuqta (:) o'zi qo'yiladi.
// Masalan: 0830 deb yozsangiz → 08:30

import { TextField } from './TextField';
import { textSize } from '@/theme';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

function formatTimeInput(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 4); // faqat raqamlar, ko'pi bilan 4 ta
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}

export function TimeField({ label, value, onChange }: Props) {
  return (
    <TextField
      label={label}
      containerStyle={{ flex: 1 }}
      value={value}
      onChangeText={(text) => onChange(formatTimeInput(text))}
      placeholder="08:30"
      keyboardType="number-pad"
      maxLength={5}
      style={{ textAlign: 'center', fontSize: textSize.title3, fontWeight: '700' }}
    />
  );
}
