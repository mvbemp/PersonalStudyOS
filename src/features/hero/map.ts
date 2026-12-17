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

// ---------- Baholar va davomat (/gradebook/semesters-list, /gradebook/gradebook-data) ----------

export type HeroSemester = { id: string; name: string; start: string | null; end: string | null; current: boolean; rdMin: number; absenceLimit: number | null; absenceNoReasonLimit: number | null };

export function mapSemesters(raw: unknown): HeroSemester[] {
  const list = Array.isArray(raw) ? raw : Array.isArray(obj(raw).data) ? (obj(raw).data as unknown[]) : [];
  return list
    .map((x) => obj(x))
    .filter((s) => Number(s.status) !== 4 && (s.id ?? s.semester_id) != null)
    .map((s) => {
      const b = toDate(s.begin_date), e = toDate(s.end_date);
      return {
        id: str(s.id ?? s.semester_id),
        name: str(s.semester_name) || 'Semestr',
        start: b ? toISODate(b) : null,
        end: e ? toISODate(e) : null,
        current: Number(s.current) === 1,
        rdMin: Number(s.rd_min) || 0,
        absenceLimit: s.limit_absence_all != null ? Number(s.limit_absence_all) : null,
        absenceNoReasonLimit: s.limit_absence_no_reason != null ? Number(s.limit_absence_no_reason) : null,
      };
    });
}

// Joriy semestr: "current" belgisi, bo'lmasa bugun oralig'ida, bo'lmasa eng oxirgisi
export function pickSemester(list: HeroSemester[], today = toISODate(new Date())): HeroSemester | null {
  return list.find((s) => s.current) ?? list.find((s) => s.start && s.end && s.start <= today && today <= s.end) ?? [...list].sort((a, b) => (b.start ?? '').localeCompare(a.start ?? ''))[0] ?? null;
}

export type HeroAttendance = 'keldi' | 'kechikdi' | 'kelmadi' | 'sababli';
const ATT: Record<number, HeroAttendance> = { 1: 'keldi', 2: 'kechikdi', 3: 'kelmadi', 4: 'sababli' };

export type HeroGrade = { key: string; subject: string; title: string; score: number; maxScore: number; type: 'joriy' | 'oraliq' | 'yakuniy'; date: string };
export type HeroAttendanceRecord = { key: string; subject: string; date: string; status: HeroAttendance };
export type HeroSubjectSummary = {
  subject: string;
  teacher: string;
  current: number[]; // joriy reytinglar
  midterms: number[]; // oraliq nazoratlar
  rd: number | null; // ruxsat reytingi
  exam: number | null;
  final: number | null;
  lessons: number; // jami darslar
  absences: number; // jami qoldirilgan
  absencesNoReason: number;
  absencePercent: number; // %
  absencesLeft: number | null; // yana qancha qoldirish mumkin
  admitted: boolean | null; // imtihonga ruxsat
};

const mark = (v: unknown): number | null => {
  const m = obj(v).mark ?? v;
  const n = Number(m);
  return m === null || m === undefined || m === '' || !Number.isFinite(n) ? null : n;
};
const markDate = (v: unknown) => {
  const d = toDate(obj(v).rating_date);
  return d ? toISODate(d) : null;
};

export function mapGradebook(raw: unknown, today = toISODate(new Date())): { grades: HeroGrade[]; attendance: HeroAttendanceRecord[]; subjects: HeroSubjectSummary[] } {
  const rs = obj(obj(raw).resultSubjects);
  const grades: HeroGrade[] = [];
  const attendance: HeroAttendanceRecord[] = [];
  const subjects: HeroSubjectSummary[] = [];
  for (const [key, valRaw] of Object.entries(rs)) {
    const v = obj(valRaw);
    const subj = obj(v.subject);
    const admit = obj(v.admit);
    const name = str(subj.name) || str(admit.name);
    if (!name) continue;
    const sid = str(admit.subject_id) || str(subj.load_id) || key;
    const teacher = Object.values(obj(subj.employee)).map(str).filter(Boolean).join(', ');
    const list = (x: unknown) => (Array.isArray(x) ? x : []);

    const current = list(v.rating).map(mark).filter((n): n is number => n !== null);
    const midterms = list(v.rk).map(mark).filter((n): n is number => n !== null);
    list(v.rating).forEach((r, i) => {
      const m = mark(r);
      if (m !== null) grades.push({ key: `hero:g:${sid}:r${i}`, subject: name, title: `Joriy reyting ${i + 1}`, score: m, maxScore: 100, type: 'joriy', date: markDate(r) ?? today });
    });
    list(v.rk).forEach((r, i) => {
      const m = mark(r);
      if (m !== null) grades.push({ key: `hero:g:${sid}:rk${i}`, subject: name, title: `Oraliq nazorat ${i + 1}`, score: m, maxScore: 100, type: 'oraliq', date: markDate(r) ?? today });
    });
    const exam = mark(v.e);
    if (exam !== null) grades.push({ key: `hero:g:${sid}:e`, subject: name, title: 'Imtihon', score: exam, maxScore: 100, type: 'yakuniy', date: markDate(v.e) ?? today });

    // Reytinglar bo'lmasa — har dars bahosi (joriy) hisobga olinadi
    const events = list(v.events).map(obj);
    for (const ev of events) {
      const sched = list(ev.schedule).map(obj)[0];
      const d = toDate(sched?.begin_time) ?? toDate(ev.begin_time);
      if (!d) continue;
      const date = toISODate(d);
      const status = ATT[Number(ev.status)];
      const evId = str(ev.id) || `${date}-${str(ev.lesson_number)}`;
      if (status) attendance.push({ key: `hero:a:${sid}:${evId}`, subject: name, date, status });
      const m = Number(ev.status) === 3 ? null : mark(ev.mark);
      if (!current.length && m !== null && m > 0) grades.push({ key: `hero:g:${sid}:l${evId}`, subject: name, title: str(ev.lesson_name) || 'Dars bahosi', score: m, maxScore: 100, type: 'joriy', date });
    }

    const lessons = Number(admit.lessons_count) || events.length;
    const absences = Number(admit.absence_count_all) || attendance.filter((a) => a.key.startsWith(`hero:a:${sid}:`) && (a.status === 'kelmadi' || a.status === 'sababli')).length;
    const avail = admit.avaibale_count_all ?? admit.available_count_all;
    subjects.push({
      subject: name,
      teacher,
      current,
      midterms,
      rd: mark(v.rd),
      exam,
      final: mark(v.final_grade),
      lessons,
      absences,
      absencesNoReason: Number(admit.absence_count_no_reason) || 0,
      absencePercent: Number.isFinite(Number(admit.allPercent)) && admit.allPercent != null ? Number(admit.allPercent) : lessons ? Math.round((absences / lessons) * 100) : 0,
      absencesLeft: avail != null && Number.isFinite(Number(avail)) ? Number(avail) : null,
      admitted: admit.admit == null || admit.admit === '' ? null : String(admit.admit) === '1',
    });
  }
  subjects.sort((a, b) => a.subject.localeCompare(b.subject));
  return { grades, attendance, subjects };
}

// ---------- Kurslar va materiallar (/subject/my-list, /subject/get-by-id) ----------

// HTML tavsif → oddiy matn (teglar olib tashlanadi, &nbsp; va h.k. ochiladi)
export function htmlToText(html: unknown): string {
  return str(html)
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h\d)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

export type HeroCourse = {
  id: string;
  name: string;
  code: string;
  credits: number;
  ects: number;
  teachers: string[];
  control: string; // nazorat turi (imtihon, sinov ...)
  lectures: number;
  practices: number;
  labs: number;
};

const textHtml = (v: unknown) => (typeof v === 'object' && v ? '' : str(v));

export function mapCourse(raw: unknown): HeroCourse | null {
  const c = obj(raw);
  const name = textHtml(c.name).replace(/&amp;/g, '&');
  if (!name || c.id == null) return null;
  const teachers = [...(Array.isArray(c.employee) ? c.employee : []), ...(Array.isArray(c.pps) ? c.pps : [])].map((e) => personName(obj(e).person ?? e)).filter(Boolean);
  return {
    id: str(c.id),
    name,
    code: str(c.code),
    credits: Number(c.credit_count) || 0,
    ects: Number(c.ects) || 0,
    teachers: [...new Set(teachers)],
    control: str(obj(c.controlType).name),
    lectures: Number(c.lecture_count) || 0,
    practices: Number(c.practice_count) || 0,
    labs: Number(c.laboratory_count) || 0,
  };
}

// /subject/my-list → { currentSubject: [...], semesters: { …: { subjects: [...] } } }
export function mapCourses(raw: unknown): HeroCourse[] {
  const r = obj(raw);
  const current = Array.isArray(r.currentSubject) ? r.currentSubject : Array.isArray(raw) ? (raw as unknown[]) : [];
  const out = new Map<string, HeroCourse>();
  for (const x of current) {
    const c = mapCourse(x);
    if (c) out.set(c.id, c);
  }
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export type HeroFile = { id: string; name: string; ext: string; url: string; size: string };
export type HeroLink = { name: string; url: string };
export type HeroCourseLesson = { id: string; name: string; week: number; type: string; description: string; files: HeroFile[]; links: HeroLink[]; videos: HeroFile[]; books: string[] };
export type HeroCourseDetail = { description: string; documents: HeroFile[]; lessons: HeroCourseLesson[] };

const LESSON_TYPE_NAMES: Record<number, string> = { 0: 'Ma’ruza', 1: 'Amaliyot', 2: 'Laboratoriya', 3: 'Test' };

function mapFile(raw: unknown): HeroFile | null {
  const f = obj(raw);
  if (Number(f.deleted) === 1) return null;
  const url = str(f.fileFullUrl ?? f.link ?? f.url);
  const ext = (str(f.file_extension ?? f.fileExtension) || url.split('?')[0].split('.').pop() || '').replace(/^\./, '').toLowerCase();
  const name = str(f.name) || `fayl.${ext}`;
  if (!url) return null;
  return { id: str(f.id) || url, name: /\.\w{2,5}$/.test(name) || !ext ? name : `${name}.${ext}`, ext, url, size: str(f.fileSize ?? f.file_size) };
}

export function mapCourseDetail(raw: unknown): HeroCourseDetail {
  // Hero ilovasi javobni d[0] (fan) va d.subjectMaterial (hujjatlar) deb o'qiydi — JSON'da bu
  // {"0": {...}, "subjectMaterial": [...]} obyekti. Ehtiyot uchun massiv va to'g'ridan-to'g'ri obyekt ham.
  const root = obj(raw);
  const r = Array.isArray(raw) ? obj(raw[0]) : root['0'] && typeof root['0'] === 'object' ? obj(root['0']) : root;
  const docsRaw = root.subjectMaterial ?? r.subjectMaterial;
  const list = (v: unknown) => (Array.isArray(v) ? v : []);
  const lessons: HeroCourseLesson[] = list(r.lessons).map((lRaw, i) => {
    const l = obj(lRaw);
    const lt = obj(l.lessonType);
    const typeNum = Number(lt.type);
    return {
      id: str(l.id) || String(i),
      name: str(l.name) || `${str(lt.name) || LESSON_TYPE_NAMES[typeNum] || 'Dars'} ${Number(l.lessonNumber) || i + 1}`,
      week: Number(l.week_number) || 0,
      type: str(lt.name) || LESSON_TYPE_NAMES[typeNum] || '',
      description: htmlToText(l.description),
      files: list(l.lessonMaterials).map(mapFile).filter((x): x is HeroFile => !!x),
      links: list(l.links).map((x) => ({ name: str(obj(x).name) || str(obj(x).url), url: str(obj(x).url) })).filter((x) => /^https?:\/\//.test(x.url)),
      videos: list(l.lessonVideoMaterials).map(mapFile).filter((x): x is HeroFile => !!x),
      books: [...list(l.books), ...list(l.booksRecommended)].map((b) => str(obj(b).name)).filter(Boolean),
    };
  });
  lessons.sort((a, b) => a.week - b.week);
  return { description: htmlToText(r.description), documents: list(docsRaw).map(mapFile).filter((x): x is HeroFile => !!x), lessons };
}
