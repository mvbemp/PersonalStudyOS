// Ilovaning barcha ranglari shu yerda saqlanadi.
// Rangni o'zgartirmoqchi bo'lsangiz — faqat shu faylni tahrirlang.

export const colors = {
  background: '#0A0F1E', // asosiy to'q ko'k (navy) fon
  surface: '#121A2F', // kartochkalar foni
  surfaceLight: '#1A2440', // biroz ochroq yuzalar
  border: '#232F52', // nozik chegaralar

  text: '#F1F4FF', // asosiy matn
  textMuted: '#8A95B8', // ikkinchi darajali matn

  blue: '#4F7CFF', // ko'k urg'u
  violet: '#8B5CF6', // binafsha urg'u
  cyan: '#22D3EE',
  green: '#34D399',
  amber: '#FBBF24',
  pink: '#F472B6',
  red: '#F87171', // xato va o'chirish uchun
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  md: 14,
  lg: 20,
  xl: 28,
} as const;
