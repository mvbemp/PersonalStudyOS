// HERO INTEGRATSIYASI TESTLARI: xaritalash, sinxron (soxta server), qayta kirish, xavfsizlik, tahlil.

import { beforeEach, describe, expect, jest, test } from '@jest/globals';

const mockMem = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => mockMem.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => void mockMem.set(k, v)),
  deleteItemAsync: jest.fn(async (k: string) => void mockMem.delete(k)),
}));
jest.mock('@/lib/backup', () => ({ saveAutoSnapshot: jest.fn(async () => undefined) }));
jest.mock('@/features/ai/request', () => ({ aiJson: jest.fn() }));

/* eslint-disable @typescript-eslint/no-require-imports */
const { htmlToText, mapCourseDetail, mapCourses, mapGradebook, mapSemesters, pickSemester, mapExams, mapHomework, mapProfile, mapScheduleDays, personName, toDate, weekRange } = require('@/features/hero/map') as typeof import('@/features/hero/map');
const { useSettingsStore } = require('@/features/settings/store') as typeof import('@/features/settings/store');
const { connectHero, syncHero, autoSyncHero, shape, loadCourseDetail } = require('@/features/hero/sync') as typeof import('@/features/hero/sync');
const { loadCredentials } = require('@/features/hero/credentials') as typeof import('@/features/hero/credentials');
const { useHeroStore } = require('@/features/hero/store') as typeof import('@/features/hero/store');
const { analyzeStudy } = require('@/features/hero/analysis') as typeof import('@/features/hero/analysis');
const { useScheduleStore } = require('@/features/schedule/store') as typeof import('@/features/schedule/store');
const { useStudyStore } = require('@/features/study/store') as typeof import('@/features/study/store');
const { useAcademicStore } = require('@/features/studyCenter/stores') as typeof import('@/features/studyCenter/stores');
const { heroDownload, HERO_UNIVERSITIES } = require('@/features/hero/api') as typeof import('@/features/hero/api');
/* eslint-enable @typescript-eslint/no-require-imports */

const unix = (y: number, m: number, d: number, h: number, min: number) => Math.floor(new Date(y, m - 1, d, h, min).getTime() / 1000);
const person = { sur_name_kz: 'Siddiqova', first_name_kz: 'Farangizxon', last_name_kz: 'Ravshanjon Qizi', sur_name_ru: 'Сиддикова' };

// Foydalanuvchi skrinshotidagi darslar, Hero formatida
const SCHEDULE = [
  { day: String(unix(2026, 12, 17, 0, 0)), holiday: null, events: [
    { begin_time: unix(2026, 12, 17, 9, 55), end_time: unix(2026, 12, 17, 11, 15), subject: { name: 'Sanoat iqtisodiyoti' }, subjectType: { name: 'Seminar' }, auditorium: { aud_num: 'B-302', campus: { num: 'B bino' } }, employee: { person } },
    { begin_time: unix(2026, 12, 17, 12, 45), end_time: unix(2026, 12, 17, 14, 5), subject: { name: 'Statistika' }, subjectType: { name: 'Maruza' }, auditorium: { aud_num: 'D-310' }, employee: { person: { sur_name_kz: 'YUSUPOV', first_name_kz: 'ABBOSXON', last_name_kz: 'ALIYEVICH' } } },
  ] },
  { day: String(unix(2026, 12, 18, 0, 0)), holiday: null, events: [
    { begin_time: unix(2026, 12, 18, 9, 55), end_time: unix(2026, 12, 18, 11, 15), subject: { name: 'Xorijiy til' }, subjectType: { name: 'Amaliy mashgulot' }, auditorium: { aud_num: 'A-404' }, employee: {} },
  ] },
];
const QUIZ = { count: 2, data: {
  a: { schedule_id: '77', schedule_begin_time: String(unix(2026, 12, 22, 10, 0)), schedule_end_time: String(unix(2026, 12, 22, 11, 20)), subject_name: 'Statistika', subject_control_type_name: 'Oraliq nazorat', quiz_name: 'ON-1', lastQuizUserResult: {} },
  b: { schedule_id: '78', schedule_begin_time: String(unix(2026, 12, 1, 10, 0)), schedule_end_time: String(unix(2026, 12, 1, 11, 0)), subject_name: 'Xorijiy til', subject_control_type_name: 'Oraliq nazorat', quiz_name: 'ON-1', lastQuizUserResult: { status: 1 } },
} };
const HOMEWORK = { count_items: 2, data: [
  { homework_working_id: 501, theme_name: 'Regressiya tahlili', subject: { name: 'Statistika' }, time: String(unix(2026, 12, 19, 23, 59)), status_name: 'Новое', rating: null, homework_learner: {} },
  { homework_working_id: 502, theme_name: 'Essay', subject: { name: 'Xorijiy til' }, time: String(unix(2026, 12, 10, 23, 59)), status_name: 'Проверено', rating: 85, homework_learner: {} },
] };

const USER = {
  id: 5, email: 'talaba@kokanduni.uz', phone_number: '+998901234567', study_year: '2',
  person: { sur_name_kz: 'Karimov', first_name_kz: 'Aziz', last_name_kz: 'Botir o‘g‘li', birth_day: '2005-04-12', imagesUrls: { image: { '400x400': 'https://cdn.hero.study/p.jpg' } } },
  learner: { IDU: '220145', status: { name: 'O‘qimoqda' }, qualification: { name: 'Moliya va moliyaviy texnologiyalar' } },
  department: { name: 'Iqtisodiyot fakulteti' },
  learner_groups: [{ name: 'MM-22-01' }],
  imagesUrls: { avatar: { '290x290': 'https://cdn.hero.study/a.jpg' } },
};

const SEMESTERS = [
  { id: '11', semester_name: '2025-2026 kuzgi', begin_date: String(unix(2025, 9, 1, 0, 0)), end_date: String(unix(2026, 1, 20, 0, 0)), current: '0', status: '2', rd_min: '50', limit_absence_all: '20' },
  { id: '12', semester_name: '2026-2027 kuzgi', begin_date: String(unix(2026, 9, 1, 0, 0)), end_date: String(unix(2027, 1, 20, 0, 0)), current: '1', status: '2', rd_min: '50', limit_absence_all: '20', limit_absence_no_reason: '10' },
  { id: '13', semester_name: 'Arxiv', status: '4' },
];
const lesson = (id: number, d: number, status: number, mark: string | null) => ({ id, status, mark, lesson_type: 1, lesson_name: `Mavzu ${id}`, schedule: [{ begin_time: String(unix(2026, 12, d, 9, 55)) }] });
const GRADEBOOK = { settings: {}, resultSubjects: {
  s1: {
    admit: { subject_id: '301', lessons_count: '30', absence_count_all: '5', absence_count_no_reason: '3', allPercent: '16.7', avaibale_count_all: '1', admit: '1' },
    subject: { name: 'Statistika', employee: { 9: 'Yusupov A.' }, load_id: '9001' },
    rating: [{ mark: '78', rating_date: String(unix(2026, 10, 15, 0, 0)) }, { mark: '84', rating_date: String(unix(2026, 11, 20, 0, 0)) }],
    rk: [{ mark: '70' }], rd: { mark: '79' }, e: null, final_grade: null,
    events: [lesson(1, 1, 1, '80'), lesson(2, 8, 3, '0'), lesson(3, 10, 2, null), lesson(4, 15, 4, null), lesson(5, 17, 0, null)],
  },
  s2: {
    admit: { subject_id: '302', lessons_count: '20', absence_count_all: '1', allPercent: '5', admit: '0' },
    subject: { name: 'Xorijiy til', employee: {} },
    rating: [], rk: [], rd: { mark: '45' },
    events: [lesson(6, 2, 1, '90'), lesson(7, 9, 1, '75')],
  },
} };

const MY_LIST = { currentSubject: [
  { id: 41, name: 'Statistika', code: 'STAT-201', credit_count: '6', ects: '6', controlType: { name: 'Imtihon' }, lecture_count: 30, practice_count: 30, employee: [{ person: { sur_name_kz: 'Yusupov', first_name_kz: 'Abbos' } }] },
  { id: 42, name: 'Xorijiy til', code: 'ENG-101', credit_count: '4', controlType: { name: 'Sinov' }, practice_count: 60, employee: [] },
], semesters: {} };
const COURSE_41 = { 0: {
  id: 41, name: 'Statistika', description: '<p>Fan <b>statistik</b> usullarni o&#39;rgatadi.</p><ul><li>Tavsifiy</li><li>Regressiya</li></ul>',
  lessons: [
    { id: 901, name: 'Kirish', week_number: 1, lessonType: { name: 'Lekciya', type: 0 }, description: '<p>Statistika predmeti va usullari haqida batafsil.</p>', lessonMaterials: [{ id: 1, name: 'Ma’ruza 1', file_extension: 'pdf', fileFullUrl: 'https://api.kokand.hero.study/v1/storage/a.pdf', fileSize: '1.2 MB', deleted: 0 }, { id: 2, name: 'eski', file_extension: 'pdf', fileFullUrl: 'x', deleted: 1 }], links: [{ name: 'Video dars', url: 'https://youtu.be/x' }, { name: 'yomon', url: 'javascript:1' }], books: [{ name: 'Statistika asoslari' }], lessonVideoMaterials: [] },
    { id: 902, name: null, week_number: 2, lessonType: { name: '', type: 1 }, lessonNumber: 1, lessonMaterials: [], links: [], books: [] },
  ],
}, subjectMaterial: [{ id: 7, name: 'Sillabus', file_extension: 'docx', fileFullUrl: '/storage/s.docx', deleted: 0 }] };

type Route = (url: URL, init?: RequestInit) => { status: number; body: unknown };
function server(routes: Record<string, Route>) {
  const calls: { url: string; auth: string | null }[] = [];
  const fn = (async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    const auth = (init?.headers as Record<string, string> | undefined)?.Authorization ?? null;
    calls.push({ url: input, auth });
    const key = url.pathname.replace('/v1', '');
    const r = routes[key]?.(url, init) ?? { status: 404, body: { message: 'Not found' } };
    return new Response(JSON.stringify(r.body), { status: r.status });
  }) as unknown as typeof fetch;
  return { fn, calls };
}
const ok = (body: unknown): Route => () => ({ status: 200, body });
const NOW = new Date(2026, 11, 16, 21, 30); // chorshanba

describe('map', () => {
  test('toDate: unix soniya, millisekund, ISO; "08:30" — null', () => {
    expect(toDate(unix(2026, 12, 17, 9, 55))?.getHours()).toBe(9);
    expect(toDate(String(unix(2026, 12, 17, 9, 55) * 1000))?.getMinutes()).toBe(55);
    expect(toDate('2026-12-17 09:55:00')?.getDate()).toBe(17);
    expect(toDate('08:30')).toBeNull();
  });

  test('o‘qituvchi ismi: Familiya Ism Otasining ismi (kz → ru → en)', () => {
    expect(personName(person)).toBe('Siddiqova Farangizxon Ravshanjon Qizi');
    expect(personName({ sur_name_ru: 'Иванов', first_name_ru: 'Иван' })).toBe('Иванов Иван');
    expect(personName(null)).toBe('');
  });

  test('darslar: sana, kun, vaqt, xona, o‘qituvchi, tur', () => {
    const { lessons } = mapScheduleDays(SCHEDULE);
    expect(lessons).toHaveLength(3);
    expect(lessons[0]).toMatchObject({ date: '2026-12-17', day: 4, start: '09:55', end: '11:15', subject: 'Sanoat iqtisodiyoti', room: 'B-302 · B bino', teacher: 'Siddiqova Farangizxon Ravshanjon Qizi', type: 'Seminar' });
    expect(lessons[1].type).toBe('Ma’ruza');
    expect(lessons[2]).toMatchObject({ day: 5, type: 'Amaliyot', teacher: '' });
  });

  test('darslar: "HH:MM" vaqtlar va sanasi kun maydonida bo‘lsa ham', () => {
    const { lessons } = mapScheduleDays([{ day: '2026-12-21', events: [{ begin_time: '08:30', end_time: '09:50', subject: { name: 'X' } }] }]);
    expect(lessons[0]).toMatchObject({ date: '2026-12-21', day: 1, start: '08:30' });
  });

  test('imtihonlar: o‘tgan/topshirilgan — bajarilgan, kelajakdagi — ochiq', () => {
    const e = mapExams(QUIZ, '2026-12-16');
    const st = e.find((x) => x.subject === 'Statistika')!;
    expect(st).toMatchObject({ externalId: 'hero:imtihon:77', kind: 'imtihon', title: 'Oraliq nazorat', dueDate: '2026-12-22', done: false });
    expect(st.note).toContain('10:00–11:20');
    expect(e.find((x) => x.subject === 'Xorijiy til')!.done).toBe(true);
  });

  test('uy vazifalari: muddat, baho bilan — bajarilgan', () => {
    const h = mapHomework(HOMEWORK);
    expect(h[0]).toMatchObject({ externalId: 'hero:vazifa:501', title: 'Regressiya tahlili', subject: 'Statistika', dueDate: '2026-12-19', done: false });
    expect(h[1]).toMatchObject({ done: true });
    expect(h[1].note).toContain('Baho: 85');
  });

  test('profil: ism, guruh, kurs, fakultet, mutaxassislik, ID, rasm', () => {
    expect(mapProfile(USER)).toEqual({
      fullName: 'Karimov Aziz Botir o‘g‘li', firstName: 'Aziz', surName: 'Karimov',
      email: 'talaba@kokanduni.uz', phone: '+998901234567', birthDate: '2005-04-12',
      group: 'MM-22-01', course: '2', department: 'Iqtisodiyot fakulteti', specialty: 'Moliya va moliyaviy texnologiyalar',
      studentId: '220145', status: 'O‘qimoqda', avatarUrl: 'https://cdn.hero.study/a.jpg',
    });
    expect(mapProfile({})).toBeNull();
    expect(mapProfile({ email: 'x@y.uz', learner_groups: 'G-1' })?.group).toBe('G-1');
  });

  test('semestrlar: arxiv tashlanadi, joriysi tanlanadi', () => {
    const list = mapSemesters(SEMESTERS);
    expect(list.map((x) => x.id)).toEqual(['11', '12']);
    expect(pickSemester(list)?.id).toBe('12');
    expect(pickSemester(list.map((x) => ({ ...x, current: false })), '2025-11-01')?.id).toBe('11');
  });

  test('jurnal: reyting → joriy, rk → oraliq; reytingsiz fan — dars baholari; davomat holatlari', () => {
    const gb = mapGradebook(GRADEBOOK, '2026-12-16');
    const st = gb.grades.filter((g) => g.subject === 'Statistika');
    expect(st.map((g) => `${g.type}:${g.score}`)).toEqual(['joriy:78', 'joriy:84', 'oraliq:70']);
    expect(st[0].date).toBe('2026-10-15');
    // Xorijiy tilda reyting yo'q — dars baholari (90, 75) joriy sifatida
    expect(gb.grades.filter((g) => g.subject === 'Xorijiy til').map((g) => g.score)).toEqual([90, 75]);
    const att = gb.attendance.filter((a) => a.subject === 'Statistika').map((a) => a.status);
    expect(att).toEqual(['keldi', 'kelmadi', 'kechikdi', 'sababli']); // status 0 — belgilanmagan, olinmaydi
    const sum = gb.subjects.find((x) => x.subject === 'Statistika')!;
    expect(sum).toMatchObject({ teacher: 'Yusupov A.', rd: 79, lessons: 30, absences: 5, absencesNoReason: 3, absencePercent: 16.7, absencesLeft: 1, admitted: true });
    expect(gb.subjects.find((x) => x.subject === 'Xorijiy til')!.admitted).toBe(false);
  });

  test('htmlToText', () => {
    expect(htmlToText('<p>Fan <b>statistik</b> usullarni o&#39;rgatadi.</p><ul><li>A</li><li>B</li></ul>')).toBe("Fan statistik usullarni o'rgatadi.\n• A\n• B");
  });

  test('kurslar: kod, kredit, ECTS, nazorat, o‘qituvchi, soatlar', () => {
    const c = mapCourses(MY_LIST);
    expect(c.map((x) => x.name)).toEqual(['Statistika', 'Xorijiy til']);
    expect(c[0]).toMatchObject({ id: '41', code: 'STAT-201', credits: 6, ects: 6, control: 'Imtihon', teachers: ['Yusupov Abbos'], lectures: 30, practices: 30, labs: 0 });
  });

  test('fan sahifasi: tavsif, hujjatlar, haftalar, materiallar (o‘chirilgan va xavfli havola tashlanadi)', () => {
    const d = mapCourseDetail(COURSE_41);
    expect(d.description).toContain('statistik usullarni');
    expect(d.documents).toEqual([{ id: '7', name: 'Sillabus.docx', ext: 'docx', url: '/storage/s.docx', size: '' }]);
    expect(d.lessons[0]).toMatchObject({ id: '901', name: 'Kirish', week: 1, type: 'Lekciya', books: ['Statistika asoslari'] });
    expect(d.lessons[0].files.map((f) => f.name)).toEqual(['Ma’ruza 1.pdf']);
    expect(d.lessons[0].links).toEqual([{ name: 'Video dars', url: 'https://youtu.be/x' }]);
    expect(d.lessons[1]).toMatchObject({ name: 'Amaliyot 1', type: 'Amaliyot', week: 2 });
    // JSON orqali o'tganda ham (server javobi aynan shunday keladi)
    const viaJson = mapCourseDetail(JSON.parse(JSON.stringify(COURSE_41)));
    expect(viaJson.documents).toHaveLength(1);
    expect(viaJson.lessons).toHaveLength(2);
    // Massiv ko'rinishi ham qabul qilinadi
    expect(mapCourseDetail([COURSE_41[0]]).lessons).toHaveLength(2);
  });

  test('weekRange — 7 kun', () => {
    const r = weekRange('2026-12-14');
    expect(r.endTime - r.beginTime).toBe(7 * 86400 - 60);
  });
});

describe('sinxron (soxta Hero serveri)', () => {
  beforeEach(() => {
    mockMem.clear();
    useHeroStore.setState({ connected: false, login: '', lastSync: null, lastError: null, diagnostics: null, autoSync: true });
    useScheduleStore.setState({ lessons: [{ id: 'old', day: 2, start: '08:30', end: '09:50', subject: 'Eski dars', room: '', teacher: '', type: 'Ma’ruza' }] });
    useSettingsStore.getState().setName('');
    useAcademicStore.setState({ grades: [{ id: 'mine-grade', subject: 'Fizika', title: 'Qo‘lda', score: 90, maxScore: 100, weight: 1, type: 'joriy', date: '2026-12-01', createdAt: 1, semesterId: 'hero:12' }], attendance: [] });
    useStudyStore.setState({ tasks: [{ id: 'mine', title: 'Mening vazifam', kind: 'vazifa', subject: '', dueDate: null, priority: 'orta', note: '', done: false, createdAt: 1, completedAt: null }] });
  });

  const routes = (): Record<string, Route> => ({
    '/users/login': (_u, init) => {
      const b = JSON.parse(String(init?.body));
      return b.email === 'talaba' && b.pass === 'sir' ? { status: 200, body: { token: 'T1' } } : { status: 422, body: [{ message: 'Введен неверный логин или пароль.' }] };
    },
    '/schedule/list': ok(SCHEDULE),
    '/quiz/schedule-quiz-list': ok(QUIZ),
    '/homework/list': ok(HOMEWORK),
    '/users/current': ok(USER),
    '/gradebook/semesters-list': ok(SEMESTERS),
    '/subject/my-list': ok(MY_LIST),
    '/subject/get-by-id': (u) => (u.searchParams.get('id') === '41' ? { status: 200, body: COURSE_41 } : { status: 404, body: { message: 'yo‘q' } }),
    '/gradebook/gradebook-data': (u) => (u.searchParams.get('semester_id') === '12' ? { status: 200, body: GRADEBOOK } : { status: 200, body: { resultSubjects: {} } }),
  });

  test('ulanish: login/parol saqlanadi, jadval, imtihon va vazifalar keladi, qo‘lda kiritilgan vazifa qoladi', async () => {
    const { fn, calls } = server(routes());
    const r = await connectHero('talaba', 'sir', fn);
    expect(r).toMatchObject({ lessons: 3, exams: 2, homework: 2, scheduleChanged: true, errors: [] });
    expect(await loadCredentials()).toEqual({ login: 'talaba', password: 'sir' });
    expect(calls.find((c) => c.url.includes('/schedule/list'))?.auth).toBe('Bearer T1');
    const subjects = useScheduleStore.getState().lessons.map((l) => l.subject);
    expect(subjects).not.toContain('Eski dars'); // Hero butun haftani beradi
    expect(subjects).toContain('Statistika');
    const tasks = useStudyStore.getState().tasks;
    expect(tasks.map((t) => t.title)).toEqual(expect.arrayContaining(['Mening vazifam', 'Oraliq nazorat', 'Regressiya tahlili', 'Essay']));
    expect(useHeroStore.getState().connected).toBe(true);
    expect(useHeroStore.getState().profile?.group).toBe('MM-22-01');
    expect(useSettingsStore.getState().name).toBe('Aziz'); // salomlashish uchun ism
    // Baholar va davomat akademik bo'limga tushdi
    const ac = useAcademicStore.getState();
    expect(ac.activeSemesterId).toBe('hero:12');
    expect(ac.semesters.find((x) => x.id === 'hero:12')?.name).toBe('2026-2027 kuzgi (Hero)');
    expect(ac.grades.filter((g) => g.semesterId === 'hero:12' && g.id.startsWith('hero:'))).toHaveLength(5);
    expect(ac.attendance.filter((a) => a.semesterId === 'hero:12')).toHaveLength(6);
    expect(ac.grades.find((g) => g.id === 'mine-grade')?.title).toBe('Qo‘lda');
    expect(useHeroStore.getState().gradebook?.subjects).toHaveLength(2);
    // Kurslar va kreditlar (GPA uchun)
    expect(useHeroStore.getState().courses.map((c) => c.code)).toEqual(['STAT-201', 'ENG-101']);
    expect(useAcademicStore.getState().credits).toMatchObject({ Statistika: 6, 'Xorijiy til': 4 });
    expect(useHeroStore.getState().diagnostics).toContain('schedule/list: [2]');
    expect(useHeroStore.getState().diagnostics).not.toContain('Statistika'); // diagnostikada qiymatlar yo'q
  });

  test('qayta sinxron: takrorlanmaydi; foydalanuvchi «bajarildi» deb belgilagani saqlanadi', async () => {
    const { fn } = server(routes());
    await connectHero('talaba', 'sir', fn);
    const hw = useStudyStore.getState().tasks.find((t) => t.externalId === 'hero:vazifa:501')!;
    useStudyStore.getState().toggleTask(hw.id);
    await syncHero({ fetchImpl: fn, now: NOW });
    const tasks = useStudyStore.getState().tasks;
    expect(tasks.filter((t) => t.externalId === 'hero:vazifa:501')).toHaveLength(1);
    expect(useAcademicStore.getState().grades.filter((g) => g.semesterId === 'hero:12' && g.id.startsWith('hero:'))).toHaveLength(5); // takrorlanmadi
    expect(tasks.find((t) => t.externalId === 'hero:vazifa:501')!.done).toBe(true);
    expect(tasks).toHaveLength(5);
  });

  test('qo‘lda yozilgan ism saqlanadi, Hero ismi faqat bo‘sh yoki avvalgi Hero ismi bo‘lsa yoziladi', async () => {
    useSettingsStore.getState().setName('Sardor');
    const { fn } = server(routes());
    await connectHero('talaba', 'sir', fn);
    expect(useSettingsStore.getState().name).toBe('Sardor');
  });

  test('fan sahifasi: token bilan yuklanadi va keshlanadi', async () => {
    const { fn, calls } = server(routes());
    await connectHero('talaba', 'sir', fn);
    const realFetch = global.fetch;
    global.fetch = fn;
    try {
      const d = await loadCourseDetail('41');
      expect(d.lessons).toHaveLength(2);
      const n = calls.filter((c) => c.url.includes('/subject/get-by-id')).length;
      await loadCourseDetail('41');
      expect(calls.filter((c) => c.url.includes('/subject/get-by-id')).length).toBe(n); // keshdan
      await loadCourseDetail('41', true);
      expect(calls.filter((c) => c.url.includes('/subject/get-by-id')).length).toBe(n + 1);
    } finally {
      global.fetch = realFetch;
    }
  });

  test('heroDownload: nisbiy manzil, 404 bo‘lsa «/v1» siz variant', async () => {
    const seen: string[] = [];
    const f = (async (u: string) => {
      seen.push(u);
      return u.includes('/v1/storage') ? new Response('', { status: 404 }) : new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    }) as unknown as typeof fetch;
    const bytes = await heroDownload(HERO_UNIVERSITIES[0], 'T', 'https://api.kokand.hero.study/v1/storage/a.pdf', f);
    expect([...bytes]).toEqual([1, 2, 3]);
    expect(seen).toEqual(['https://api.kokand.hero.study/v1/storage/a.pdf', 'https://api.kokand.hero.study/storage/a.pdf']);
    seen.length = 0;
    await heroDownload(HERO_UNIVERSITIES[0], 'T', '/storage/s.docx', f);
    expect(seen[0]).toBe('https://api.kokand.hero.study/storage/s.docx');
  });

  test('noto‘g‘ri parol — tushunarli xato, hech narsa saqlanmaydi', async () => {
    const { fn } = server(routes());
    await expect(connectHero('talaba', 'xato', fn)).rejects.toThrow('Login yoki parol noto‘g‘ri');
    expect(await loadCredentials()).toBeNull();
    expect(useScheduleStore.getState().lessons[0].subject).toBe('Eski dars');
  });

  test('token eskirsa — saqlangan parol bilan o‘zi qayta kiradi', async () => {
    let logins = 0;
    const r = routes();
    const { fn } = server({
      ...r,
      '/users/login': (u, i) => {
        logins++;
        return { status: 200, body: { token: `T${logins}` } };
      },
      // eskirgan T1 — ikkala usulda ham (Bearer va ?access-token) rad etiladi
      '/schedule/list': (u, i) => ((i?.headers as Record<string, string>)?.Authorization === 'Bearer T1' || u.searchParams.get('access-token') === 'T1' ? { status: 401, body: { status: 401 } } : { status: 200, body: SCHEDULE }),
    });
    await connectHero('talaba', 'sir', fn); // T1 bilan — 401 → qayta kirish → T2
    expect(logins).toBe(2);
    expect(useHeroStore.getState().lastSync?.lessons).toBe(3);
  });

  test('xavfsizlik: format tanilmasa jadval o‘zgarmaydi; bitta bo‘lim xatosi boshqalarini to‘xtatmaydi', async () => {
    const { fn } = server({ ...routes(), '/schedule/list': ok([{ day: 'x', events: [{ foo: 1 }, { bar: 2 }] }]), '/homework/list': () => ({ status: 500, body: { message: 'Server error' } }) });
    const r = await connectHero('talaba', 'sir', fn);
    expect(useScheduleStore.getState().lessons.map((l) => l.subject)).toEqual(['Eski dars']);
    expect(r.errors.some((e) => e.includes('formati tanilmadi'))).toBe(true);
    expect(r.errors.some((e) => e.startsWith('Uy vazifalari'))).toBe(true);
    expect(r.exams).toBe(2);
  });

  test('autoSync: yaqinda yangilangan bo‘lsa qayta so‘ramaydi; ulanmagan bo‘lsa hech narsa qilmaydi', async () => {
    await autoSyncHero(NOW); // ulanmagan
    const { fn, calls } = server(routes());
    await connectHero('talaba', 'sir', fn);
    const n = calls.length;
    useHeroStore.getState().set({ lastSync: { ...useHeroStore.getState().lastSync!, at: Date.now(), week: '2026-12-14' } });
    await autoSyncHero(NOW);
    expect(calls.length).toBe(n);
  });

  test('shape — faqat tuzilish', () => {
    expect(shape({ a: [{ name: 'Ali' }], b: 1 })).toBe('{a:[1] {name:string}, b:number}');
  });
});

describe('analyzeStudy', () => {
  test('yaqin imtihon, muddati o‘tgan vazifa va darssiz kun tavsiyalari', () => {
    const base = { priority: 'orta' as const, note: '', createdAt: 1, completedAt: null, done: false };
    const tasks = [
      { ...base, id: '1', kind: 'imtihon' as const, title: 'Oraliq nazorat', subject: 'Statistika', dueDate: '2026-12-18' },
      { ...base, id: '2', kind: 'vazifa' as const, title: 'Essay', subject: 'Xorijiy til', dueDate: '2026-12-10' },
      { ...base, id: '3', kind: 'vazifa' as const, title: 'Regressiya', subject: 'Statistika', dueDate: '2026-12-18' },
    ];
    const lessons = [
      { id: 'a', day: 4, start: '12:45', end: '14:05', subject: 'Statistika', room: '', teacher: '', type: 'Ma’ruza' as const },
      { id: 'b', day: 5, start: '08:30', end: '09:50', subject: 'Statistika', room: '', teacher: '', type: 'Seminar' as const },
    ];
    const a = analyzeStudy(tasks, lessons, '2026-12-16');
    expect(a.upcomingExams.map((e) => e.id)).toEqual(['1']);
    expect(a.overdue.map((t) => t.id)).toEqual(['2']);
    const text = a.insights.map((i) => i.text).join('\n');
    expect(text).toContain('Statistika');
    expect(text).toContain('2 kundan keyin');
    expect(text).toContain('muddati o‘tgan');
    expect(text).toContain('2 ta muddat');
    expect(text).toContain('darssiz');
    expect(a.weekMinutes).toBe(160);
  });

  test('jurnal tahlili: ruxsat yo‘q, qoldirish chegarasi, past RD', () => {
    const gb = mapGradebook(GRADEBOOK, '2026-12-16');
    const sem = mapSemesters(SEMESTERS)[1];
    const text = analyzeStudy([], [], '2026-12-16', { semester: sem, subjects: gb.subjects }).insights.map((i) => i.text).join('\n');
    expect(text).toContain('Imtihonga ruxsat yo‘q: Xorijiy til');
    expect(text).toContain('Statistika: 5 ta qoldirilgan dars');
    expect(text).toContain('Yana faqat 1 ta qoldirish mumkin');
    expect(text).toContain('Xorijiy til — 45');
  });
});
