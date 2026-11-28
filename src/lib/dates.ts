// SANA BILAN ISHLASH — barcha bo'limlar uchun umumiy yordamchilar.
//
// Sanalarni "YYYY-MM-DD" ko'rinishidagi matn sifatida saqlaymiz (masalan "2026-11-28").
// Bu oddiy, xotirada joy kam oladi va solishtirish oson ("2026-11-28" < "2026-12-01").

const weekdays = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

export const MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
];

const pad = (n: number) => String(n).padStart(2, '0');

// Date → "2026-11-28" (telefonning mahalliy vaqti bo'yicha)
export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// "2026-11-28" → Date (mahalliy vaqt, kun boshi)
export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(): string {
  return toISODate(new Date());
}

// Bugundan n kun keyingi/oldingi sana: addDaysISO(1) — ertaga, addDaysISO(-1) — kecha
export function addDaysISO(days: number, from: Date = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return toISODate(d);
}

// Ikki sana orasidagi kunlar farqi (b - a)
export function daysBetween(aISO: string, bISO: string): number {
  return Math.round((fromISODate(bISO).getTime() - fromISODate(aISO).getTime()) / 86_400_000);
}

// "Shanba, 28-noyabr"
export function formatUzbekDate(date: Date): string {
  return `${weekdays[date.getDay()]}, ${date.getDate()}-${MONTHS[date.getMonth()]}`;
}

// "2026-11-28" → "28-noyabr" (joriy yil bo'lmasa, yil ham qo'shiladi)
export function formatShortDate(iso: string): string {
  const d = fromISODate(iso);
  const base = `${d.getDate()}-${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === new Date().getFullYear() ? base : `${base}, ${d.getFullYear()}`;
}

// Odamga qulay nom: "Bugun", "Ertaga", "Kecha" yoki "28-noyabr"
export function formatRelativeDate(iso: string): string {
  const diff = daysBetween(todayISO(), iso);
  if (diff === 0) return 'Bugun';
  if (diff === 1) return 'Ertaga';
  if (diff === -1) return 'Kecha';
  return formatShortDate(iso);
}

// "noyabr 2026" — oy sarlavhasi uchun
export function formatMonthYear(date: Date): string {
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

// Foydalanuvchi yozadigan ko'rinish "28.11.2026" ↔ saqlanadigan "2026-11-28"
export function isoToDisplay(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

export function displayToISO(text: string): string | null {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text);
  if (!match) return null;
  const [, d, m, y] = match.map(Number);
  const date = new Date(y, m - 1, d);
  // 31.02.2026 kabi mavjud bo'lmagan sanalarni rad etamiz
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return toISODate(date);
}

// Kun vaqtiga qarab salomlashish
export function getGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 5) return 'Xayrli tun';
  if (hour < 12) return 'Xayrli tong';
  if (hour < 18) return 'Xayrli kun';
  return 'Xayrli kech';
}
