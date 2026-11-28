// AI AMALLARI (tools) — AI yordamchi ilovada bajara oladigan ishlar.
//
// Qanday ishlaydi:
//  1. Gemini'ga amallar ro'yxati yuboriladi (TOOL_DECLARATIONS): nomi, nima qilishi, qanday ma'lumot kerakligi.
//  2. Foydalanuvchi "Ertaga 10:00 da fizika bor" desa, Gemini "add_lesson" amalini chaqirishni so'raydi.
//  3. executeTool() shu amalni bajaradi — xuddi siz ilovada qo'lda qo'shgandek, o'sha store orqali.
//  4. Natija Gemini'ga qaytariladi va u foydalanuvchiga javob yozadi.
//
// Har bir amal "summary" qaytaradi — chatda AI javobi ostida "✓ Dars qo'shildi: ..." deb ko'rinadi.

import { useDocumentsStore } from '@/features/documents/store';
import { useFinanceStore } from '@/features/finance/store';
import { categoriesFor, getCategory, type TransactionType } from '@/features/finance/types';
import { expensesByCategory, filterByMonth, getBalance, sumByType } from '@/features/finance/utils';
import { useScheduleStore } from '@/features/schedule/store';
import { LESSON_TYPES, type LessonInput, type LessonType } from '@/features/schedule/types';
import { getDayName, getLessonsForDay, isValidTime, validateLesson } from '@/features/schedule/utils';
import { useStudyStore } from '@/features/study/store';
import { PRIORITIES, type Priority } from '@/features/study/types';
import { sortTasks } from '@/features/study/utils';
import { daysBetween, formatShortDate, todayISO } from '@/lib/dates';
import { formatMoney } from '@/lib/money';

const EXPENSE_KEYS = categoriesFor('xarajat').map((c) => c.key);
const INCOME_KEYS = categoriesFor('daromad').map((c) => c.key);
const PRIORITY_KEYS = PRIORITIES.map((p) => p.value);

// ---------- 1. Gemini'ga yuboriladigan amallar ro'yxati ----------

export const TOOL_DECLARATIONS = [
  {
    name: 'list_lessons',
    description: "Dars jadvalidagi darslarni ko'rsatadi. day berilmasa — butun hafta.",
    parameters: {
      type: 'object',
      properties: {
        day: { type: 'integer', description: 'Hafta kuni: 1=Dushanba … 6=Shanba, 0=Yakshanba' },
      },
    },
  },
  {
    name: 'add_lesson',
    description: "Dars jadvaliga yangi dars qo'shadi (har hafta takrorlanadi).",
    parameters: {
      type: 'object',
      properties: {
        day: { type: 'integer', description: 'Hafta kuni: 1=Dushanba … 6=Shanba, 0=Yakshanba' },
        start: { type: 'string', description: 'Boshlanish vaqti "SS:DD", masalan "08:30"' },
        end: { type: 'string', description: 'Tugash vaqti "SS:DD". Aytilmasa — boshlanishdan 80 daqiqa keyin' },
        subject: { type: 'string', description: 'Fan nomi' },
        type: { type: 'string', enum: [...LESSON_TYPES], description: 'Dars turi' },
        room: { type: 'string', description: 'Xona (ixtiyoriy)' },
        teacher: { type: 'string', description: "O'qituvchi (ixtiyoriy)" },
      },
      required: ['day', 'start', 'end', 'subject'],
    },
  },
  {
    name: 'delete_lesson',
    description: "Darsni jadvaldan o'chiradi. lesson_id ni avval list_lessons orqali bilib ol.",
    parameters: {
      type: 'object',
      properties: { lesson_id: { type: 'string' } },
      required: ['lesson_id'],
    },
  },
  {
    name: 'list_tasks',
    description: "Vazifalar ro'yxati (Mening o'qishim bo'limi).",
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['active', 'done', 'all'], description: 'Standart: active' },
      },
    },
  },
  {
    name: 'add_task',
    description: "Yangi vazifa qo'shadi (uy vazifasi, referat, imtihonga tayyorgarlik va h.k.).",
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Vazifa nomi' },
        subject: { type: 'string', description: 'Fan nomi (ixtiyoriy)' },
        due_date: { type: 'string', description: 'Muddat "YYYY-MM-DD". Aytilmasa — bo\'sh qoldir' },
        priority: { type: 'string', enum: PRIORITY_KEYS, description: 'Muhimlik: past, orta, yuqori' },
        note: { type: 'string', description: 'Izoh (ixtiyoriy)' },
      },
      required: ['title'],
    },
  },
  {
    name: 'complete_task',
    description: 'Vazifani bajarildi deb belgilaydi. task_id ni list_tasks orqali bil.',
    parameters: {
      type: 'object',
      properties: { task_id: { type: 'string' } },
      required: ['task_id'],
    },
  },
  {
    name: 'delete_task',
    description: "Vazifani o'chiradi. task_id ni list_tasks orqali bil.",
    parameters: {
      type: 'object',
      properties: { task_id: { type: 'string' } },
      required: ['task_id'],
    },
  },
  {
    name: 'add_transaction',
    description: "Moliyaga daromad yoki xarajat yozadi (so'mda).",
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['xarajat', 'daromad'] },
        amount: { type: 'number', description: "Summa so'mda, masalan 25000" },
        category: {
          type: 'string',
          enum: [...EXPENSE_KEYS, ...INCOME_KEYS],
          description: `Xarajat uchun: ${EXPENSE_KEYS.join(', ')}. Daromad uchun: ${INCOME_KEYS.join(', ')}`,
        },
        date: { type: 'string', description: 'Sana "YYYY-MM-DD". Aytilmasa — bugun' },
        note: { type: 'string', description: 'Izoh (ixtiyoriy), masalan "tushlik"' },
      },
      required: ['type', 'amount', 'category'],
    },
  },
  {
    name: 'finance_summary',
    description: "Balans va berilgan oy bo'yicha daromad/xarajat hisoboti, oxirgi yozuvlar bilan.",
    parameters: {
      type: 'object',
      properties: { month: { type: 'string', description: 'Oy "YYYY-MM". Aytilmasa — joriy oy' } },
    },
  },
  {
    name: 'delete_transaction',
    description: "Moliyaviy yozuvni o'chiradi. transaction_id ni finance_summary orqali bil.",
    parameters: {
      type: 'object',
      properties: { transaction_id: { type: 'string' } },
      required: ['transaction_id'],
    },
  },
  {
    name: 'add_note',
    description: "Hujjatlar bo'limiga yangi konspekt yozadi.",
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        body: { type: 'string', description: 'Konspekt matni' },
        subject: { type: 'string', description: 'Fan nomi (ixtiyoriy)' },
      },
      required: ['title', 'body'],
    },
  },
  {
    name: 'search_notes',
    description: "Konspektlar ichidan qidiradi (sarlavha, fan va matn bo'yicha).",
    parameters: {
      type: 'object',
      properties: { query: { type: 'string' } },
      required: ['query'],
    },
  },
];

// ---------- 2. Amallarni bajarish ----------

export type ToolResult = {
  response: Record<string, unknown>; // Gemini'ga qaytariladigan natija
  summary?: string; // chatda ko'rsatiladigan qisqa yozuv (faqat o'zgartiruvchi amallar uchun)
};

type Args = Record<string, unknown>;

// AI yuborgan qiymatlarni xavfsiz o'qish uchun yordamchilar
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v));
const isISODate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
const fail = (error: string): ToolResult => ({ response: { ok: false, error } });

function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function executeTool(name: string, args: Args): ToolResult {
  try {
    switch (name) {
      case 'list_lessons': {
        const lessons = useScheduleStore.getState().lessons;
        const day = args.day === undefined ? null : num(args.day);
        const list = day === null ? lessons : getLessonsForDay(lessons, day);
        return {
          response: {
            ok: true,
            lessons: list.map((l) => ({
              id: l.id, day: l.day, day_name: getDayName(l.day), start: l.start, end: l.end,
              subject: l.subject, type: l.type, room: l.room, teacher: l.teacher,
            })),
          },
        };
      }

      case 'add_lesson': {
        const start = str(args.start);
        const input: LessonInput = {
          day: num(args.day),
          start,
          end: str(args.end) || (isValidTime(start) ? addMinutes(start, 80) : ''),
          subject: str(args.subject),
          type: (LESSON_TYPES as readonly string[]).includes(str(args.type)) ? (str(args.type) as LessonType) : 'Ma’ruza',
          room: str(args.room),
          teacher: str(args.teacher),
        };
        if (!Number.isInteger(input.day) || input.day < 0 || input.day > 6) return fail('day 0..6 oralig‘ida bo‘lishi kerak');
        const problem = validateLesson(input, useScheduleStore.getState().lessons);
        if (problem) return fail(problem);
        useScheduleStore.getState().addLesson(input);
        return {
          response: { ok: true },
          summary: `Dars qo‘shildi: ${input.subject} (${getDayName(input.day)}, ${input.start}–${input.end})`,
        };
      }

      case 'delete_lesson': {
        const lesson = useScheduleStore.getState().lessons.find((l) => l.id === str(args.lesson_id));
        if (!lesson) return fail('Bunday dars topilmadi');
        useScheduleStore.getState().deleteLesson(lesson.id);
        return {
          response: { ok: true },
          summary: `Dars o‘chirildi: ${lesson.subject} (${getDayName(lesson.day)}, ${lesson.start})`,
        };
      }

      case 'list_tasks': {
        const status = str(args.status) || 'active';
        const tasks = useStudyStore.getState().tasks.filter((t) =>
          status === 'all' ? true : status === 'done' ? t.done : !t.done,
        );
        return {
          response: {
            ok: true,
            tasks: sortTasks(tasks).map((t) => ({
              id: t.id, title: t.title, subject: t.subject, due_date: t.dueDate,
              priority: t.priority, done: t.done, note: t.note,
            })),
          },
        };
      }

      case 'add_task': {
        const title = str(args.title);
        if (!title) return fail('Vazifa nomi bo‘sh');
        const due = str(args.due_date);
        if (due && !isISODate(due)) return fail('due_date "YYYY-MM-DD" ko‘rinishida bo‘lishi kerak');
        // AI ba'zan yilni adashtiradi (masalan 2025). O'tib ketgan muddat — deyarli har doim xato.
        if (due && due < todayISO()) {
          return fail(`Muddat o‘tib ketgan sana: ${due}. Bugun ${todayISO()}. Yilni tekshirib, to‘g‘ri sana bilan qayta chaqir.`);
        }
        const priority = (PRIORITY_KEYS as readonly string[]).includes(str(args.priority))
          ? (str(args.priority) as Priority)
          : 'orta';
        useStudyStore.getState().addTask({ title, subject: str(args.subject), dueDate: due || null, priority, note: str(args.note) });
        return { response: { ok: true }, summary: `Vazifa qo‘shildi: ${title}${due ? ` (muddat: ${formatShortDate(due)})` : ''}` };
      }

      case 'complete_task': {
        const task = useStudyStore.getState().tasks.find((t) => t.id === str(args.task_id));
        if (!task) return fail('Bunday vazifa topilmadi');
        if (!task.done) useStudyStore.getState().toggleTask(task.id);
        return { response: { ok: true }, summary: `Bajarildi: ${task.title}` };
      }

      case 'delete_task': {
        const task = useStudyStore.getState().tasks.find((t) => t.id === str(args.task_id));
        if (!task) return fail('Bunday vazifa topilmadi');
        useStudyStore.getState().deleteTask(task.id);
        return { response: { ok: true }, summary: `Vazifa o‘chirildi: ${task.title}` };
      }

      case 'add_transaction': {
        const type = str(args.type) as TransactionType;
        if (type !== 'xarajat' && type !== 'daromad') return fail('type "xarajat" yoki "daromad" bo‘lishi kerak');
        const amount = Math.round(num(args.amount));
        if (!Number.isFinite(amount) || amount <= 0) return fail('Summa musbat son bo‘lishi kerak');
        const allowed = type === 'xarajat' ? EXPENSE_KEYS : INCOME_KEYS;
        const category = allowed.includes(str(args.category)) ? str(args.category) : allowed[allowed.length - 1];
        const date = str(args.date) || todayISO();
        if (!isISODate(date)) return fail('date "YYYY-MM-DD" ko‘rinishida bo‘lishi kerak');
        if (date > todayISO()) return fail(`Kelajakdagi sana: ${date}. Bugun ${todayISO()}. Xarajat/daromad bo‘lib o‘tgan kun bilan yoziladi.`);
        if (daysBetween(date, todayISO()) > 90) {
          return fail(`Sana juda eski: ${date}. Bugun ${todayISO()}. Yilni tekshirib, qayta chaqir.`);
        }
        useFinanceStore.getState().addTransaction({ type, amount, category, date, note: str(args.note) });
        return {
          response: { ok: true, new_balance: getBalance(useFinanceStore.getState().transactions) },
          summary: `${type === 'xarajat' ? 'Xarajat' : 'Daromad'} yozildi: ${formatMoney(amount)} · ${getCategory(category).label}`,
        };
      }

      case 'finance_summary': {
        const all = useFinanceStore.getState().transactions;
        const month = str(args.month) || todayISO().slice(0, 7);
        const items = filterByMonth(all, month);
        const { income, expense } = sumByType(items);
        return {
          response: {
            ok: true,
            balance: getBalance(all),
            month,
            month_income: income,
            month_expense: expense,
            expenses_by_category: expensesByCategory(items).map((e) => ({ category: e.category.label, total: e.total })),
            recent: [...items]
              .sort((a, b) => (a.date < b.date ? 1 : -1))
              .slice(0, 20)
              .map((t) => ({ id: t.id, type: t.type, amount: t.amount, category: getCategory(t.category).label, date: t.date, note: t.note })),
          },
        };
      }

      case 'delete_transaction': {
        const t = useFinanceStore.getState().transactions.find((x) => x.id === str(args.transaction_id));
        if (!t) return fail('Bunday yozuv topilmadi');
        useFinanceStore.getState().deleteTransaction(t.id);
        return { response: { ok: true }, summary: `Yozuv o‘chirildi: ${formatMoney(t.amount)} · ${getCategory(t.category).label}` };
      }

      case 'add_note': {
        const title = str(args.title);
        if (!title) return fail('Sarlavha bo‘sh');
        useDocumentsStore.getState().addNote({ title, body: str(args.body), subject: str(args.subject) });
        return { response: { ok: true }, summary: `Konspekt yozildi: ${title}` };
      }

      case 'search_notes': {
        const q = str(args.query).toLowerCase();
        const found = useDocumentsStore
          .getState()
          .notes.filter((n) => `${n.title} ${n.subject} ${n.body}`.toLowerCase().includes(q))
          .slice(0, 5);
        return {
          response: {
            ok: true,
            notes: found.map((n) => ({ title: n.title, subject: n.subject, body: n.body.slice(0, 2000) })),
          },
        };
      }

      default:
        return fail(`Noma'lum amal: ${name}`);
    }
  } catch {
    return fail('Amalni bajarishda kutilmagan xatolik');
  }
}
