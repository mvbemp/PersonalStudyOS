// SHAXSIYLASHTIRISH — ro'yxatlar va sof yordamchilar (ekransiz, testlanadi).

export const FONT_SCALES = [
  { value: 0.9, label: 'Kichik' },
  { value: 1, label: 'Odatiy' },
  { value: 1.15, label: 'Katta' },
  { value: 1.3, label: 'Juda katta' },
] as const;
export type FontScale = (typeof FONT_SCALES)[number]['value'];

// Bosh sahifa kartochkalari (yangi modullar shu ro'yxatga qo'shiladi)
export const HOME_CARDS = [
  { id: 'briefing', label: 'Kunlik hisobot', icon: 'sunny-outline' },
  { id: 'progress', label: 'Kunlik progress', icon: 'pie-chart-outline' },
  { id: 'exam', label: 'Eng yaqin imtihon', icon: 'school-outline' },
  { id: 'schedule', label: 'Bugungi darslar', icon: 'calendar-outline' },
  { id: 'tasks', label: 'Bugungi vazifalar', icon: 'checkbox-outline' },
  { id: 'habits', label: 'Odatlar va maqsadlar', icon: 'flag-outline' },
  { id: 'studyCenter', label: 'AI O‘quv markazi', icon: 'library-outline' },
  { id: 'ai', label: 'AI yordamchi', icon: 'sparkles-outline' },
] as const;
export type HomeCardId = (typeof HOME_CARDS)[number]['id'];
export const DEFAULT_HOME_ORDER: HomeCardId[] = HOME_CARDS.map((c) => c.id);
export type HomeLayout = { order: HomeCardId[]; hidden: HomeCardId[] };
export const DEFAULT_HOME_LAYOUT: HomeLayout = { order: DEFAULT_HOME_ORDER, hidden: [] };

// Saqlangan tartib + yangi qo'shilgan kartochkalar − noma'lum/eskirganlar
export function resolveHomeOrder(layout: HomeLayout): HomeCardId[] {
  const known = new Set<string>(DEFAULT_HOME_ORDER);
  const order = layout.order.filter((id, i, arr) => known.has(id) && arr.indexOf(id) === i);
  // Yangi qo'shilgan kartochka — standart tartibdagi qo'shnisidan keyin (yoki boshiga) qo'yiladi
  DEFAULT_HOME_ORDER.forEach((id, i) => {
    if (order.includes(id)) return;
    const prev = DEFAULT_HOME_ORDER.slice(0, i).reverse().find((p) => order.includes(p));
    order.splice(prev ? order.indexOf(prev) + 1 : 0, 0, id);
  });
  return order;
}

export function visibleHomeCards(layout: HomeLayout): HomeCardId[] {
  const hidden = new Set(layout.hidden);
  return resolveHomeOrder(layout).filter((id) => !hidden.has(id));
}

export function moveCard(layout: HomeLayout, id: HomeCardId, dir: -1 | 1): HomeLayout {
  const order = resolveHomeOrder(layout);
  const i = order.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return { ...layout, order };
  [order[i], order[j]] = [order[j], order[i]];
  return { ...layout, order };
}

export function toggleCard(layout: HomeLayout, id: HomeCardId): HomeLayout {
  const hidden = layout.hidden.includes(id) ? layout.hidden.filter((h) => h !== id) : [...layout.hidden, id];
  return { ...layout, hidden };
}

// AI yordamchining ko'rinishi va uslubi
export const AI_AVATARS = [
  { id: 'robot', label: 'Robot', icon: null },
  { id: 'sparkles', label: 'Uchqun', icon: 'sparkles' },
  { id: 'school', label: 'Ustoz', icon: 'school' },
  { id: 'planet', label: 'Sayyora', icon: 'planet' },
] as const;
export type AiAvatarId = (typeof AI_AVATARS)[number]['id'];

export const AI_LENGTHS = [
  { value: 'qisqa', label: 'Qisqa' },
  { value: 'odatiy', label: 'Odatiy' },
  { value: 'batafsil', label: 'Batafsil' },
] as const;
export type AiLength = (typeof AI_LENGTHS)[number]['value'];

export const AI_TONES = [
  { value: 'dostona', label: 'Do‘stona' },
  { value: 'rasmiy', label: 'Rasmiy' },
] as const;
export type AiTone = (typeof AI_TONES)[number]['value'];

export const DEFAULT_AI_NAME = 'AI yordamchi';

// Tizim ko'rsatmasiga qo'shiladigan qism (odatiy holatda — bo'sh, ya'ni eski xatti-harakat)
export function aiStylePrompt(name: string, length: AiLength, tone: AiTone): string {
  const parts: string[] = [];
  const n = name.trim();
  if (n && n !== DEFAULT_AI_NAME) parts.push(`Sening isming — «${n.slice(0, 30)}». Foydalanuvchi seni shu nom bilan chaqiradi.`);
  if (length === 'qisqa') parts.push('Javoblarni qisqa yoz: 2–4 gap yoki qisqa ro‘yxat. Foydalanuvchi so‘ramasa, batafsil tushuntirma.');
  if (length === 'batafsil') parts.push('Javoblarni batafsil yoz: bosqichma-bosqich tushuntir, misol keltir.');
  if (tone === 'rasmiy') parts.push('Uslub: rasmiy va xushmuomala, emoji ishlatma.');
  return parts.join('\n');
}
