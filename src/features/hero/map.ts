// HERO STUDY SPACE → ilova ma'lumotlari (sof funksiyalar, testlanadi).
//
// Hero API (kokand.hero.study platformasi kodidan aniqlangan):
//   • /schedule/list  → [{ day, holiday, events: [{ begin_time, end_time, subject{name}, subjectType{name},
//                         auditorium{aud_num, campus{num}}, employee{person{sur_name_kz, first_name_kz, …}} }] }]
//   • /quiz/schedule-quiz-list → { count, data: { …: { schedule_begin_time, schedule_end_time, subject_name,
//                         subject_control_type_name, quiz_name, schedule_id, lastQuizUserResult } } }
//   • /homework/list  → { data: [{ homework_working_id, theme_name, subject{name}, time, status_id, status_name, rating }] }
// Vaqtlar odatda unix (soniya). Ehtiyot uchun "SS:DD" va ISO satrlar ham qabul qilinadi.

import { normalizeLessonType, normalizeTime } from '@/features/schedule/photoImport';
import type { LessonInput } from '@/features/schedule/types';
import { toMinutes } from '@/features/schedule/utils';
import type { ExternalTaskInput } from '@/features/study/types';
import { toISODate } from '@/lib/dates';

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {});
const str = (v: unknown) => (v === null || v === undefined ? '' : String(v)).replace(/\s+/g, ' ').trim();
const pad = (n: number) => String(n).padStart(2, '0');

// unix soniya / millisekund / ISO satr → Date. "08:30" kabi faqat vaqt bo'lsa — null
export function toDate(v: unknown): Date | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (Number.isFinite(n) && n > 100_000_000) return new Date(n > 10_000_000_000 ? n : n * 1000);
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) {
    const d = new Date(v.replace(' ', 'T'));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

const hm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// Vaqt maydoni: unix bo'lsa — mahalliy soat, "08:30" bo'lsa — o'zi
function timeOf(v: unknown): string | null {
  const d = toDate(v);
  return d ? hm(d) : normalizeTime(v);
}

// O'qituvchi: "Familiya Ism Otasining ismi" (Hero o'zi shunday yig'adi; o'zbekcha interfeysda _kz)
export function personName(p: unknown): string {
  const o = obj(p);
  for (const lang of ['kz', 'ru', 'en']) {
    const name = [o[`sur_name_${lang}`], o[`first_name_${lang}`], o[`last_name_${lang}`]].map(str).filter(Boolean).join(' ');
    if (name) return name;
  }
  return str(o.full_name ?? o.name);
}

export type HeroLesson = LessonInput & { date: string };

// /schedule/list javobi → sanali darslar
export function mapScheduleDays(raw: unknown): { lessons: HeroLesson[]; holidays: string[] } {
  const days = Array.isArray(raw) ? raw : Array.isArray(obj(raw).data) ? (obj(raw).data as unknown[]) : [];
  const lessons: HeroLesson[] = [];
  const holidays: string[] = [];
  const seen = new Set<string>();
  for (const dayRaw of days) {
    const day = obj(dayRaw);
    const dayDate = toDate(day.day) ?? toDate(day.date);
    if (day.holiday && dayDate) holidays.push(toISODate(dayDate));
    for (const evRaw of Array.isArray(day.events) ? day.events : []) {
      const ev = obj(evRaw);
      const begin = toDate(ev.begin_time);
      const date = begin ?? dayDate;
      const start = timeOf(ev.begin_time);
      const end = timeOf(ev.end_time);
      const subject = str(obj(ev.subject).name) || str(ev.subject_name);
      if (!date || !start || !end || !subject || toMinutes(end) <= toMinutes(start)) continue;
      const aud = obj(ev.auditorium);
      const room = [str(aud.aud_num) || str(aud.name), str(obj(aud.campus).num) || str(aud.campus_name)].filter(Boolean).join(' · ');
      const iso = toISODate(date);
      const key = `${iso}|${start}|${subject.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      lessons.push({
        date: iso,
        day: date.getDay(),
        start,
        end,
        subject: subject.slice(0, 60),
        room: room.slice(0, 60),
        teacher: personName(obj(ev.employee).person).slice(0, 60),
        type: normalizeLessonType(str(obj(ev.subjectType).name) || str(obj(ev.subjectType).short_name)),
      });
    }
  }
  lessons.sort((a, b) => a.date.localeCompare(b.date) || toMinutes(a.start) - toMinutes(b.start));
  return { lessons, holidays };
}

// /quiz/schedule-quiz-list javobi → imtihon/nazoratlar (kind: 'imtihon')
export function mapExams(raw: unknown, today = toISODate(new Date())): ExternalTaskInput[] {
  const data = obj(raw).data;
  const list = Array.isArray(data) ? data : data && typeof data === 'object' ? Object.values(data as Obj) : [];
  const out: ExternalTaskInput[] = [];
  for (const itRaw of list) {
    const it = obj(itRaw);
    const begin = toDate(it.schedule_begin_time);
    const end = toDate(it.schedule_end_time);
    const subject = str(it.subject_name) || str(obj(it.subject).name);
    if (!begin || !subject) continue;
    const control = str(it.subject_control_type_name);
    const quiz = str(it.quiz_name);
    const id = str(it.schedule_id) || `${subject}-${begin.getTime()}`;
    const result = obj(it.lastQuizUserResult);
    const passed = [1, '1'].includes(result.status as never) || Number(result.score ?? result.result ?? 0) > 0;
    const date = toISODate(begin);
    out.push({
      externalId: `hero:imtihon:${id}`,
      kind: 'imtihon',
      title: (control || quiz || 'Nazorat').slice(0, 80),
      subject: subject.slice(0, 60),
      dueDate: date,
      priority: 'yuqori',
      note: [`${hm(begin)}${end ? `–${hm(end)}` : ''}`, quiz && quiz !== control ? quiz : '', 'Hero'].filter(Boolean).join(' · '),
      done: passed || date < today,
    });
  }
  return out;
}

// /homework/list javobi → uy vazifalari (kind: 'vazifa')
const DONE_WORDS = /провер|сдан|принят|выполн|оцен|tekshir|topshir|qabul|bajar|baholan|checked|submitted|done|accepted/i;
export function mapHomework(raw: unknown): ExternalTaskInput[] {
  const r = obj(raw);
  const list = Array.isArray(r.data) ? r.data : Array.isArray(raw) ? (raw as unknown[]) : [];
  const out: ExternalTaskInput[] = [];
  for (const itRaw of list) {
    const it = obj(itRaw);
    const learner = obj(it.homework_learner);
    const id = str(it.homework_working_id) || str(learner.id) || str(it.homework_id);
    const title = str(it.theme_name) || str(obj(learner.homework).theme_name);
    if (!id || !title) continue;
    const deadline = toDate(it.time) ?? toDate(learner.date_off);
    const status = str(it.status_name);
    const rating = Number(it.rating ?? learner.rating ?? 0);
    const sent = Number(learner.date_send_learner ?? 0) > 0;
    out.push({
      externalId: `hero:vazifa:${id}`,
      kind: 'vazifa',
      title: title.slice(0, 80),
      subject: (str(obj(it.subject).name) || str(it.subject_sort_name)).slice(0, 60),
      dueDate: deadline ? toISODate(deadline) : null,
      priority: 'orta',
      note: [deadline ? `Muddat: ${hm(deadline)}` : '', status, rating > 0 ? `Baho: ${rating}` : '', 'Hero'].filter(Boolean).join(' · '),
      done: rating > 0 || sent || DONE_WORDS.test(status),
    });
  }
  return out;
}

// Hafta oralig'i (Hero ilovasi kabi: mahalliy sana, UTC yarim tun bilan)
export function weekRange(monday: string): { beginTime: number; endTime: number } {
  const [y, m, d] = monday.split('-').map(Number);
  const begin = Date.UTC(y, m - 1, d, 0, 0, 0) / 1000;
  return { beginTime: begin, endTime: begin + 7 * 86400 - 60 };
}

// /users/current javobi → profil (shaxsiy va o'qish ma'lumotlari)
export type HeroProfile = {
  fullName: string; // "Familiya Ism Otasining ismi"
  firstName: string;
  surName: string;
  email: string;
  phone: string;
  birthDate: string | null; // "YYYY-MM-DD"
  group: string;
  course: string; // kurs (study_year)
  department: string; // fakultet / kafedra
  specialty: string; // mutaxassislik (learner.qualification.name)
  studentId: string; // IDU
  status: string;
  avatarUrl: string | null;
};

const LANGS = ['kz', 'ru', 'en'];
const pick = (o: Obj, base: string) => {
  for (const l of LANGS) {
    const v = str(o[`${base}_${l}`]);
    if (v && v !== 'null') return v;
  }
  return '';
};
const img = (v: unknown, size: string) => {
  const s = str(obj(v)[size]);
  return /^https?:\/\//.test(s) ? s : null;
};

export function mapProfile(raw: unknown): HeroProfile | null {
  const u = obj(raw);
  const p = obj(u.person);
  const learner = obj(u.learner);
  const surName = pick(p, 'sur_name') || str(u.sur_name);
  const firstName = pick(p, 'first_name');
  const lastName = pick(p, 'last_name') || str(u.last_name);
  const fullName = [surName, firstName, lastName].filter(Boolean).join(' ');
  if (!fullName && !str(u.email)) return null;
  const groups = Array.isArray(u.learner_groups) ? u.learner_groups : u.learner_groups ? [u.learner_groups] : [];
  const birth = toDate(p.birth_day) ?? (typeof p.birth_day === 'string' && /^\d{4}-\d{2}-\d{2}/.test(p.birth_day) ? toDate(p.birth_day) : null);
  const status = obj(learner.status);
  return {
    fullName,
    firstName,
    surName,
    email: str(u.email),
    phone: str(u.phone_number),
    birthDate: birth ? toISODate(birth) : null,
    group: groups.map((g) => (typeof g === 'object' ? str(obj(g).name) : str(g))).filter(Boolean).join(', '),
    course: str(u.study_year),
    department: str(obj(u.department).name),
    specialty: str(obj(learner.qualification).name),
    studentId: str(learner.IDU) || str(u.idu),
    status: typeof learner.status === 'object' ? str(status.name) : str(learner.status),
    avatarUrl: img(obj(u.imagesUrls).avatar, '290x290') ?? img(obj(obj(p.imagesUrls).image), '400x400'),
  };
}
