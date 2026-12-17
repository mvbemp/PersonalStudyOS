// HERO SINXRONI: darslar (haftalik jadval), imtihon/nazoratlar va uy vazifalari.
//
// Qachon: ulanganda, ilova ochilganda/qaytganda (3 soatda bir martadan ko'p emas), "Hozir yangilash" da.
// Hafta: yakshanba/shanba — kelasi hafta, boshqa kunlari — joriy hafta (targetWeek).
// Token eskirsa — saqlangan login/parol bilan o'zi qayta kiradi.
// Xavfsizlik: javobni o'qib bo'lmasa (darslar bor-u, birortasi tanilmasa) jadvalga tegilmaydi.

import { diffWeeks, targetWeek } from '@/features/schedule/photoImport';
import { useScheduleStore } from '@/features/schedule/store';
import { useStudyStore } from '@/features/study/store';
import { saveAutoSnapshot } from '@/lib/backup';
import { heroDownload, heroGet, heroLogin, HeroError, HERO_UNIVERSITIES, type HeroUniversity } from './api';
import { loadCredentials, loadToken, saveCredentials, saveToken } from './credentials';
import { mapCourseDetail, mapCourses, mapExams, mapGradebook, mapHomework, mapProfile, mapScheduleDays, mapSemesters, pickSemester, weekRange } from './map';
import { useAcademicStore } from '@/features/studyCenter/stores';
import { useSettingsStore } from '@/features/settings/store';
import { useHeroStore, type HeroSyncReport } from './store';

type Fetch = typeof fetch;
const AUTO_INTERVAL_MS = 3 * 3600_000;
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

export const heroUniversity = (): HeroUniversity => HERO_UNIVERSITIES.find((u) => u.id === useHeroStore.getState().universityId) ?? HERO_UNIVERSITIES[0];

// Birinchi ulanish: login tekshiriladi, keyin to'liq sinxron
export async function connectHero(login: string, password: string, fetchImpl: Fetch = fetch): Promise<HeroSyncReport> {
  const token = await heroLogin(heroUniversity(), login, password, fetchImpl);
  await saveCredentials({ login: login.trim(), password });
  await saveToken(token);
  useHeroStore.getState().set({ connected: true, login: login.trim(), lastError: null });
  return syncHero({ fetchImpl });
}

// Javob tuzilishi (kalitlar va turlar, QIYMATLARSIZ) — shaxsiy ma'lumot chiqmaydi
export function shape(v: unknown, depth = 0): string {
  if (depth > 3) return '…';
  if (Array.isArray(v)) return `[${v.length}]${v.length ? ' ' + shape(v[0], depth + 1) : ''}`;
  if (v && typeof v === 'object') return `{${Object.keys(v as object).slice(0, 25).map((k) => `${k}:${shape((v as Record<string, unknown>)[k], depth + 1)}`).join(', ')}}`;
  return v === null ? 'null' : typeof v;
}

let running: Promise<HeroSyncReport> | null = null;

export function syncHero(opts: { fetchImpl?: Fetch; now?: Date } = {}): Promise<HeroSyncReport> {
  running ??= doSync(opts).finally(() => {
    running = null;
  });
  return running;
}

async function doSync({ fetchImpl = fetch, now = new Date() }: { fetchImpl?: Fetch; now?: Date }): Promise<HeroSyncReport> {
  const uni = heroUniversity();
  const creds = await loadCredentials();
  if (!creds) throw new HeroError('Hero’ga ulanmagan', 0, true);

  let token = await loadToken();
  const relogin = async () => {
    token = await heroLogin(uni, creds.login, creds.password, fetchImpl);
    await saveToken(token);
  };
  if (!token) await relogin();
  // 401 bo'lsa — bir marta qayta kirib, takrorlaymiz
  const get = async (path: string, params: Record<string, string | number>) => {
    try {
      return await heroGet(uni, token!, path, params, fetchImpl);
    } catch (e) {
      if (e instanceof HeroError && e.status === 401) {
        await relogin();
        return heroGet(uni, token!, path, params, fetchImpl);
      }
      throw e;
    }
  };

  const week = targetWeek(now);
  const report: HeroSyncReport = { at: Date.now(), week: week.monday, lessons: null, exams: null, homework: null, scheduleChanged: false, errors: [] };
  const diag: string[] = [];
  const fail = (what: string, e: unknown) => {
    if (e instanceof HeroError && e.auth) throw e; // login muammosi — butun sinxron to'xtaydi
    report.errors.push(`${what}: ${e instanceof Error ? e.message : 'xato'}`);
  };

  // 0) Profil — ism, guruh, kurs, fakultet, rasm
  try {
    const raw = await get('/users/current', {});
    diag.push(`users/current: ${shape(raw)}`);
    const profile = mapProfile(raw);
    if (profile) {
      const prevHeroName = useHeroStore.getState().profile?.firstName ?? '';
      useHeroStore.getState().set({ profile });
      // Salomlashishdagi ism: bo'sh bo'lsa yoki avval Hero'dan olingan bo'lsa — yangilanadi (qo'lda yozilgani saqlanadi)
      const settings = useSettingsStore.getState();
      const current = settings.name.trim();
      if (profile.firstName && (!current || current === prevHeroName)) settings.setName(profile.firstName);
      report.profile = true;
    } else report.errors.push('Profil: javob formati tanilmadi');
  } catch (e) {
    fail('Profil', e);
  }

  // 1) Darslar
  try {
    const raw = await get('/schedule/list', weekRange(week.monday));
    diag.push(`schedule/list: ${shape(raw)}`);
    const { lessons } = mapScheduleDays(raw);
    const rawEvents = (Array.isArray(raw) ? raw : []).reduce((n: number, d) => n + (Array.isArray((d as { events?: unknown[] })?.events) ? (d as { events: unknown[] }).events.length : 0), 0);
    if (rawEvents > 0 && lessons.length === 0) {
      report.errors.push('Darslar: javob formati tanilmadi — jadval o‘zgartirilmadi (Diagnostika’ni yuboring)');
    } else if (Array.isArray(raw)) {
      const inputs = lessons.map(({ date: _d, ...l }) => l);
      const before = useScheduleStore.getState().lessons;
      const d = diffWeeks(before, inputs);
      report.scheduleChanged = d.added > 0 || d.removed > 0;
      if (report.scheduleChanged) {
        await saveAutoSnapshot('Hero’dan jadval yangilanishidan oldin').catch(() => undefined);
        useScheduleStore.getState().replaceWeek(inputs, ALL_DAYS);
      }
      report.lessons = inputs.length;
    } else {
      report.errors.push('Darslar: kutilmagan javob — jadval o‘zgartirilmadi');
    }
  } catch (e) {
    fail('Darslar', e);
  }

  // 2) Imtihon va nazoratlar
  try {
    const raw = await get('/quiz/schedule-quiz-list', { page: 1, limit: 100, quiz_event_type: 1 });
    diag.push(`quiz/schedule-quiz-list: ${shape(raw)}`);
    const exams = mapExams(raw);
    useStudyStore.getState().syncExternal('hero:imtihon:', exams);
    report.exams = exams.length;
  } catch (e) {
    fail('Imtihonlar', e);
  }

  // 3) Uy vazifalari
  try {
    const raw = await get('/homework/list', { page: 1, limit: 100 });
    diag.push(`homework/list: ${shape(raw)}`);
    const hw = mapHomework(raw);
    useStudyStore.getState().syncExternal('hero:vazifa:', hw);
    report.homework = hw.length;
  } catch (e) {
    fail('Uy vazifalari', e);
  }

  // 4) Baholar va davomat (joriy semestr)
  try {
    const semRaw = await get('/gradebook/semesters-list', {});
    diag.push(`gradebook/semesters-list: ${shape(semRaw)}`);
    const sem = pickSemester(mapSemesters(semRaw));
    if (!sem) report.errors.push('Baholar: semestr topilmadi');
    else {
      const raw = await get('/gradebook/gradebook-data', { semester_id: sem.id });
      diag.push(`gradebook/gradebook-data: ${shape(raw)}`);
      const gb = mapGradebook(raw);
      const rawCount = Object.keys((raw as { resultSubjects?: object } | null)?.resultSubjects ?? {}).length;
      if (rawCount > 0 && gb.subjects.length === 0) report.errors.push('Baholar: javob formati tanilmadi — o‘zgartirilmadi (Diagnostika’ni yuboring)');
      else {
        useAcademicStore.getState().syncExternalAcademic({ id: `hero:${sem.id}`, name: `${sem.name} (Hero)`, start: sem.start, end: sem.end }, gb.grades, gb.attendance, true);
        useHeroStore.getState().set({ gradebook: { semester: sem, subjects: gb.subjects } });
        report.grades = gb.grades.length;
        report.attendance = gb.attendance.length;
      }
    }
  } catch (e) {
    fail('Baholar va davomat', e);
  }

  // 5) Kurslar (fanlar) — kredit GPA uchun Akademik bo'limga ham yoziladi
  try {
    const raw = await get('/subject/my-list', {});
    diag.push(`subject/my-list: ${shape(raw)}`);
    const courses = mapCourses(raw);
    useHeroStore.getState().set({ courses });
    const ac = useAcademicStore.getState();
    for (const c of courses) if (c.credits > 0 && ac.credits[c.name] !== c.credits) ac.setCredits(c.name, c.credits);
    report.courses = courses.length;
  } catch (e) {
    fail('Kurslar', e);
  }

  useHeroStore.getState().set({ lastSync: report, lastError: report.errors[0] ?? null, diagnostics: diag.join('\n') });
  return report;
}

// Ilova ochilganda/qaytganda: ulangan bo'lsa va oxirgi sinxron 3 soatdan eski bo'lsa (yoki hafta almashgan bo'lsa)
export async function autoSyncHero(now = new Date()): Promise<void> {
  const s = useHeroStore.getState();
  if (!s.connected || !s.autoSync) return;
  const due = !s.lastSync || now.getTime() - s.lastSync.at > AUTO_INTERVAL_MS || s.lastSync.week !== targetWeek(now).monday;
  if (!due) return;
  try {
    await syncHero({ now });
  } catch (e) {
    useHeroStore.getState().set({ lastError: e instanceof Error ? e.message : 'Hero bilan sinxron bo‘lmadi' });
  }
}

// ---------- Token bilan ishlash (fan sahifasi va materiallar uchun) ----------

async function withToken<T>(fn: (uni: HeroUniversity, token: string) => Promise<T>): Promise<T> {
  const uni = heroUniversity();
  const creds = await loadCredentials();
  if (!creds) throw new HeroError('Hero’ga ulanmagan', 0, true);
  let token = await loadToken();
  if (!token) {
    token = await heroLogin(uni, creds.login, creds.password);
    await saveToken(token);
  }
  try {
    return await fn(uni, token);
  } catch (e) {
    if (!(e instanceof HeroError && e.status === 401)) throw e;
    token = await heroLogin(uni, creds.login, creds.password);
    await saveToken(token);
    return fn(uni, token);
  }
}

// Fan sahifasi: tavsif, hujjatlar, haftalar bo'yicha darslar va materiallar (keshlanadi, 6 soat)
export async function loadCourseDetail(courseId: string, force = false) {
  const cached = useHeroStore.getState().courseDetails[courseId];
  if (cached && !force && Date.now() - cached.at < 6 * 3600_000) return cached.detail;
  const raw = await withToken((uni, token) => heroGet(uni, token, '/subject/get-by-id', { id: courseId }));
  const detail = mapCourseDetail(raw);
  useHeroStore.getState().set({ courseDetails: { ...useHeroStore.getState().courseDetails, [courseId]: { at: Date.now(), detail } } });
  return detail;
}

export function downloadHeroFile(url: string): Promise<Uint8Array> {
  return withToken((uni, token) => heroDownload(uni, token, url));
}
