// AI KUNLIK REJA
//
// 1. Ilova AI'ga faqat kerakli ma'lumotni yuboradi: tanlangan kun, o'sha kundagi band vaqtlar,
//    bo'sh oraliqlar, bajarilmagan vazifalar va yaqin imtihonlar (moliya, konspekt, suhbat — YO'Q).
// 2. AI JSON ko'rinishida bloklar qaytaradi (sxema bilan cheklangan).
// 3. validatePlan() har bir blokni tekshiradi: vaqt to'g'ri, faqat bo'sh vaqt ichida,
//    bir-biri bilan ustma-ust emas. Noto'g'ri bloklar tashlanadi.
// 4. Ekran rejani KO'RSATADI — foydalanuvchi tasdiqlamaguncha hech narsa saqlanmaydi.

import { askGeminiJson } from '@/features/ai/service';
import { isValidTime, toMinutes } from '@/features/schedule/utils';
import type { Task } from '@/features/study/types';
import { daysBetween, formatUzbekDate, fromISODate } from '@/lib/dates';
import type { FreeSlot, Occurrence } from './types';
import { overlaps } from './utils';

export type ProposedBlock = { start: string; end: string; title: string; note: string; taskId: string | null };
export type DayPlanProposal = { date: string; blocks: ProposedBlock[]; summary: string; rejected: number };

type RawPlan = { blocks?: { start?: unknown; end?: unknown; title?: unknown; note?: unknown; task_id?: unknown }[]; summary?: unknown };

const MAX_BLOCKS = 10;

export const PLAN_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: 'Kun rejasi haqida 1–2 gaplik izoh, o‘zbek tilida' },
    blocks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          start: { type: 'string', description: 'Boshlanish "SS:DD"' },
          end: { type: 'string', description: 'Tugash "SS:DD"' },
          title: { type: 'string', description: 'Qisqa nom, masalan "Fizika: imtihonga takrorlash"' },
          note: { type: 'string', description: 'Ixtiyoriy qisqa maslahat' },
          task_id: { type: 'string', description: 'Agar blok biror vazifaga tegishli bo‘lsa — uning id si' },
        },
        required: ['start', 'end', 'title'],
      },
    },
  },
  required: ['blocks'],
} as const;

const INSTRUCTION = `Sen talabaning kunlik rejasini tuzuvchi yordamchisan. Faqat O'ZBEK tilida (lotin yozuvi) yoz.
Qoidalar:
- Bloklarni FAQAT berilgan bo'sh vaqt oraliqlariga joylashtir. Darslar va boshqa band vaqtlarga tegma.
- Muhimlik tartibi: muddati o'tgan → bugungi → yaqin imtihonlarga tayyorgarlik → boshqa vazifalar.
- O'qish bloklari 25–90 daqiqa bo'lsin, uzun o'qishdan keyin 10–15 daqiqalik tanaffus qo'y.
- Ovqatlanish va dam olish uchun ham vaqt qoldir; kunni haddan tashqari to'ldirma (bo'sh vaqtning ~70% i yetarli).
- Blok biror vazifaga tegishli bo'lsa, task_id ga uning id sini yoz.
- Ko'pi bilan ${MAX_BLOCKS} ta blok.`;

export function buildPlanPrompt(date: string, busy: Occurrence[], free: FreeSlot[], tasks: Task[]): string {
  const timed = busy.filter((o) => o.start);
  const pending = tasks.filter((t) => !t.done).slice(0, 20);
  return [
    `Sana: ${formatUzbekDate(fromISODate(date))} (${date}).`,
    `Band vaqtlar: ${timed.length ? timed.map((o) => `${o.start}–${o.end} ${o.title}`).join('; ') : "yo'q"}.`,
    `Bo'sh oraliqlar: ${free.length ? free.map((f) => `${f.start}–${f.end}`).join('; ') : "yo'q"}.`,
    `Bajarilmagan vazifalar va imtihonlar:`,
    ...(pending.length
      ? pending.map(
          (t) =>
            `- id=${t.id}; ${t.kind === 'imtihon' ? 'IMTIHON' : 'vazifa'}: ${t.title}${t.subject ? ` [${t.subject}]` : ''}; ` +
            `muhimlik: ${t.priority}; ${t.dueDate ? `muddat: ${t.dueDate} (${daysBetween(date, t.dueDate)} kun)` : 'muddatsiz'}`,
        )
      : ['- yo‘q']),
    `Shu kun uchun reja tuz.`,
  ].join('\n');
}

// AI javobini tekshiradi: faqat to'g'ri va bo'sh vaqtga tushgan bloklar qoladi
export function validatePlan(raw: RawPlan, free: FreeSlot[], taskIds: Set<string>): { blocks: ProposedBlock[]; summary: string; rejected: number } {
  const items = Array.isArray(raw?.blocks) ? raw.blocks : [];
  const accepted: ProposedBlock[] = [];
  let rejected = 0;

  for (const b of items) {
    const start = typeof b.start === 'string' ? b.start.trim() : '';
    const end = typeof b.end === 'string' ? b.end.trim() : '';
    const title = typeof b.title === 'string' ? b.title.trim().slice(0, 80) : '';
    const ok =
      title &&
      isValidTime(start) &&
      isValidTime(end) &&
      toMinutes(end) > toMinutes(start) &&
      // butunlay biror bo'sh oraliq ichida
      free.some((f) => toMinutes(start) >= toMinutes(f.start) && toMinutes(end) <= toMinutes(f.end)) &&
      // avval qabul qilinganlari bilan ustma-ust emas
      !accepted.some((a) => overlaps(a.start, a.end, start, end)) &&
      accepted.length < MAX_BLOCKS;
    if (!ok) {
      rejected++;
      continue;
    }
    const taskId = typeof b.task_id === 'string' && taskIds.has(b.task_id) ? b.task_id : null;
    accepted.push({ start, end, title, note: typeof b.note === 'string' ? b.note.trim().slice(0, 200) : '', taskId });
  }

  accepted.sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  return { blocks: accepted, summary: typeof raw?.summary === 'string' ? raw.summary.trim() : '', rejected };
}

export async function generateDayPlan(
  apiKey: string,
  date: string,
  busy: Occurrence[],
  free: FreeSlot[],
  tasks: Task[],
): Promise<{ ok: true; proposal: DayPlanProposal } | { ok: false; error: string }> {
  if (free.length === 0) return { ok: false, error: 'Bu kunda bo‘sh vaqt qolmagan — rejaga joy yo‘q.' };
  const res = await askGeminiJson<RawPlan>(apiKey, INSTRUCTION, buildPlanPrompt(date, busy, free, tasks), PLAN_SCHEMA);
  if (!res.ok) return res;
  const checked = validatePlan(res.data, free, new Set(tasks.map((t) => t.id)));
  if (checked.blocks.length === 0) {
    return { ok: false, error: 'AI mos reja taklif qila olmadi. Qaytadan urinib ko‘ring.' };
  }
  return { ok: true, proposal: { date, ...checked } };
}
