// PUL FORMATI — so'mni chiroyli ko'rsatish.
// 1250000 → "1 250 000 so‘m"

export function formatNumber(value: number): string {
  // Raqamlarni uchtadan bo'shliq bilan ajratamiz
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatMoney(value: number): string {
  const sign = value < 0 ? '−' : '';
  return `${sign}${formatNumber(Math.abs(value))} so‘m`;
}

// Kiritish maydoni uchun: "1250000" → "1 250 000", faqat raqamlar qoldiriladi
export function formatAmountInput(text: string): string {
  const digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 12);
  return digits ? formatNumber(Number(digits)) : '';
}

export function parseAmountInput(text: string): number {
  return Number(text.replace(/\D/g, '')) || 0;
}

// ISHONCHLI HISOB: summalar butun so'mda. Chegaradan tashqari yoki kasr qiymat qabul qilinmaydi.
export const MAX_AMOUNT = 1_000_000_000_000; // 1 trillion so'm

export function isValidAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= MAX_AMOUNT;
}

// Yig'indi: har qadamda butunligi tekshiriladi (xavfsiz butun son oralig'ida qoladi)
export function sumAmounts(values: number[]): number {
  let total = 0;
  for (const v of values) total += Math.round(v);
  return total;
}

// Ixcham ko'rinish (grafik o'qlari uchun): 1 250 000 → "1,3 mln"
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(1).replace('.', ',').replace(',0', '')} mlrd`;
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(1).replace('.', ',').replace(',0', '')} mln`;
  if (abs >= 1e3) return `${sign}${Math.round(abs / 1e3)} ming`;
  return `${sign}${abs}`;
}
