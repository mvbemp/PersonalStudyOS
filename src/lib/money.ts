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
