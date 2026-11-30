// 3.0 · BOSQICH 4 TESTLARI: University Hub (semestrlar, JN/ON/MT/YN ulushlari, YN ga kirish,
// semestr va umumiy GPA, kreditlar, migratsiya) va O'quv yo'l xaritasi (reja, progress, qayta moslash).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, test } from '@jest/globals';
import { normalizeOutline, buildTasks, pathProgress, placeInCalendar, rebalance, studyDays, templateOutline, weekCount } from '@/features/learningPath/plan';
import type { LearningPath } from '@/features/learningPath/types';
import { ACADEMIC_MIGRATIONS, useAcademicStore } from '@/features/studyCenter/stores';
import { computeGpa, cumulativeGpa, DEFAULT_POLICY, earnedCredits, forSemester, policyPercent, SCALE_PRESETS, subjectResults, validatePolicy, type AssessmentPolicy, type Grade } from '@/lib/gpa';
import { fromISODate } from '@/lib/dates';
import { runMigrations } from '@/lib/persist';

const g = (o: Partial<Grade>): Grade => ({ id: Math.random().toString(36), subject: 'Fizika', title: 'B', score: 80, maxScore: 100, weight: 1, type: 'joriy', date: '2026-11-01', createdAt: 0, ...o });
const ULUSH: AssessmentPolicy = { ...DEFAULT_POLICY, mode: 'ulush', shares: { joriy: 20, oraliq: 30, mustaqil: 10, yakuniy: 40, test: 0, boshqa: 0 }, admissionMin: 55 };

describe('Baholash qoidasi (JN/ON/MT/YN)', () => {
  test('ulushlar bo‘yicha; kiritilmagan tur hisobga olinmaydi — «taxminiy»', () => {
    const r = policyPercent([g({ type: 'joriy', score: 90 }), g({ type: 'oraliq', score: 60 })], ULUSH);
    // (90*20 + 60*30) / 50 = 72
    expect(r.percent).toBe(72);
    expect(r.partial).toBe(true);
    expect(r.beforeFinal).toBe(72);
    expect(r.admitted).toBe(true);
  });

  test('hammasi kiritilsa — to‘liq natija; YN ga kirish sharti', () => {
    const full = [g({ type: 'joriy', score: 50 }), g({ type: 'oraliq', score: 50 }), g({ type: 'mustaqil', score: 50 }), g({ type: 'yakuniy', score: 100 })];
    const r = policyPercent(full, ULUSH);
    expect(r.percent).toBe(70); // 50*60% + 100*40%
    expect(r.partial).toBe(false);
    expect(r.beforeFinal).toBe(50);
    expect(r.admitted).toBe(false); // 50 < 55
  });

  test('qoida tekshiruvi', () => {
    expect(validatePolicy(ULUSH)).toBeNull();
    expect(validatePolicy({ ...ULUSH, shares: { ...ULUSH.shares, yakuniy: 30 } })).toContain('90%');
    expect(validatePolicy({ ...ULUSH, passPercent: 120 })).not.toBeNull();
    expect(validatePolicy({ ...ULUSH, absenceLimit: 0 })).not.toBeNull();
    expect(validatePolicy({ ...DEFAULT_POLICY, shares: { ...DEFAULT_POLICY.shares, joriy: 99 } })).toBeNull(); // vazn rejimida ulush tekshirilmaydi
  });

  test('vazn rejimida natija avvalgidek (orqaga moslik)', () => {
    const grades = [g({ score: 100, weight: 1 }), g({ score: 50, weight: 3, type: 'yakuniy' })];
    const before = subjectResults(['Fizika'], grades, [], SCALE_PRESETS[1], { Fizika: 4 });
    const after = subjectResults(['Fizika'], grades, [], SCALE_PRESETS[1], { Fizika: 4 }, DEFAULT_POLICY);
    expect(after).toEqual(before);
    expect(after[0].percent).toBe(62.5);
  });
});

describe('Semestrlar, GPA va kreditlar', () => {
  test('semestr bo‘yicha ajratish (semesterId yo‘q — birinchi semestr)', () => {
    const list = [g({ id: 'a' }), g({ id: 'b', semesterId: 'sem-1' }), g({ id: 'c', semesterId: 'S2' })];
    expect(forSemester(list, 'sem-1').map((x) => x.id)).toEqual(['a', 'b']);
    expect(forSemester(list, 'S2').map((x) => x.id)).toEqual(['c']);
  });

  test('umumiy GPA kredit bo‘yicha vaznlanadi; o‘tilgan kreditlar', () => {
    const scale = SCALE_PRESETS[1]; // GPA 4.0
    const s1 = subjectResults([], [g({ subject: 'A', score: 95 })], [], scale, { A: 6 }); // 4.0 × 6
    const s2 = subjectResults([], [g({ subject: 'B', score: 62 }), g({ subject: 'C', score: 40 })], [], scale, { B: 2, C: 4 }); // 2.0×2, 0×4
    expect(computeGpa(s1)).toBe(4);
    expect(computeGpa(s2)).toBe(0.67);
    expect(cumulativeGpa([s1, s2])).toBe(2.33); // (24 + 4 + 0) / 12
    expect(earnedCredits([...s1, ...s2], 55)).toBe(8);
  });

  test('0 kreditli fan GPA ga ta’sir qilmaydi; baho yo‘q — null', () => {
    const r = subjectResults([], [g({ subject: 'A', score: 95 }), g({ subject: 'Z', score: 10 })], [], SCALE_PRESETS[1], { A: 3, Z: 0 });
    expect(computeGpa(r)).toBe(4);
    expect(computeGpa([])).toBeNull();
  });
});

describe('Akademik store v1 → v2', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('eski baholar saqlanadi, semestr va «vazn» qoidasi qo‘shiladi', () => {
    const old = { grades: [g({ id: 'x' })], attendance: [], scale: SCALE_PRESETS[0], credits: { Fizika: 4 } };
    const s = runMigrations(old, 1, 2, ACADEMIC_MIGRATIONS) as Record<string, any>;
    expect(s.grades).toEqual(old.grades);
    expect(s.credits).toEqual({ Fizika: 4 });
    expect(s.semesters).toHaveLength(1);
    expect(s.activeSemesterId).toBe('sem-1');
    expect(s.policy.mode).toBe('vazn');
  });

  test('yangi semestr faol bo‘ladi, baho unga yoziladi; bahosi bor semestr o‘chirilmaydi', () => {
    useAcademicStore.setState({ grades: [], attendance: [], semesters: [{ id: 'sem-1', name: 'Joriy semestr', start: null, end: null }], activeSemesterId: 'sem-1' });
    const st = useAcademicStore.getState();
    const id = st.addSemester('2026–2027, 1-semestr')!;
    expect(st.addSemester('2026–2027, 1-semestr')).toBeNull();
    expect(useAcademicStore.getState().activeSemesterId).toBe(id);
    st.addGrade({ subject: 'Tarix', title: 'ON', score: 70, maxScore: 100, weight: 1, type: 'oraliq', date: '2026-11-30' });
    expect(useAcademicStore.getState().grades[0].semesterId).toBe(id);
    expect(st.deleteSemester(id)).toBe(false);
    expect(st.deleteSemester('sem-1')).toBe(true);
    expect(st.deleteSemester(id)).toBe(false); // yagona semestr
  });
});

// ---------- Yo'l xaritasi ----------

const START = '2026-12-01'; // seshanba
const END = '2026-12-28';

describe('Yo‘l xaritasi rejasi', () => {
  test('o‘qish kunlari: 6 kunlik haftada yakshanba dam', () => {
    const d = studyDays(START, '2026-12-07', 6);
    expect(d).toHaveLength(6);
    expect(d.every((x) => fromISODate(x).getDay() !== 0)).toBe(true);
    expect(studyDays(START, '2026-12-07', 5).every((x) => ![0, 6].includes(fromISODate(x).getDay()))).toBe(true);
    expect(weekCount(START, END)).toBe(4);
  });

  test('shablon: haftalar soni, darajaga qarab bosqichlar', () => {
    const w = templateOutline('Python', 'yangi', 4);
    expect(w).toHaveLength(4);
    expect(w[0].title).toBe('Asoslar');
    expect(w[3].title).toContain('loyiha');
    expect(templateOutline('Python', 'yuqori', 8).some((x) => x.title.startsWith('Chuqurlashtirish'))).toBe(true);
    // Hafta bosqichlardan kam bo'lsa ham oxirgi hafta — yakuniy loyiha
    expect(templateOutline('Python', 'boshlangich', 4).at(-1)!.title).toContain('loyiha');
    expect(templateOutline('Python', 'orta', 1)[0].title).toContain('loyiha');
  });

  test('AI rejasi tekshiruvi: noto‘g‘rilari tashlanadi, haftalar soniga moslanadi', () => {
    expect(normalizeOutline({ weeks: [] }, 3)).toBeNull();
    expect(normalizeOutline('matn', 3)).toBeNull();
    const fit = normalizeOutline({ weeks: [{ title: 'A', topics: ['a1', 'a2'] }, { title: '', topics: ['x'] }, { title: 'B', topics: [] }] }, 3)!;
    expect(fit.map((x) => x.title)).toEqual(['A', 'Takrorlash va mustahkamlash', 'Takrorlash va mustahkamlash']);
    const merged = normalizeOutline({ weeks: [{ title: 'A', topics: ['1'] }, { title: 'B', topics: ['2'] }, { title: 'C', topics: ['3'] }] }, 2)!;
    expect(merged[1].topics).toEqual(['2', '3']);
  });

  test('kunlik vazifalar: muddat ichida, kuniga bittadan, har hafta nazorat testi bilan tugaydi, takrorlash bor', () => {
    const weeks = templateOutline('Python', 'boshlangich', 4);
    const tasks = buildTasks(weeks, START, END, 45, 6);
    expect(tasks.every((t) => t.date >= START && t.date <= END && fromISODate(t.date).getDay() !== 0)).toBe(true);
    expect(new Set(tasks.map((t) => t.date)).size).toBe(tasks.length);
    for (const w of weeks) {
      const wt = tasks.filter((t) => t.week === w.index);
      expect(wt.at(-1)!.kind).toBe('test');
    }
    expect(tasks.some((t) => t.kind === 'takrorlash' && t.week === 2)).toBe(true);
    expect(tasks.every((t) => t.minutes === 45)).toBe(true);
  });
});

const makePath = (): LearningPath => {
  const weeks = templateOutline('Python', 'boshlangich', 4);
  return { id: 'p', topic: 'Python', level: 'boshlangich', goal: '', startDate: START, deadline: END, minutesPerDay: 30, daysPerWeek: 6, weeks, tasks: buildTasks(weeks, START, END, 30, 6), source: 'shablon', planEventIds: [], createdAt: 0, updatedAt: 0 };
};

describe('Progress va qayta moslash', () => {
  test('ortda qolish aniqlanadi', () => {
    const p = makePath();
    expect(pathProgress(p, START).status).toBe('rejada');
    const late = pathProgress(p, '2026-12-05');
    expect(late.behind).toBe(4);
    expect(late.status).toBe('ortda');
    p.tasks.slice(0, 6).forEach((t) => (t.done = true));
    expect(pathProgress(p, '2026-12-05').status).toBe('oldinda');
  });

  test('qayta moslash: bajarilmaganlar bugundan boshlab, tartib saqlanadi, bajarilganlar joyida', () => {
    const p = makePath();
    p.tasks[0].done = true;
    const today = '2026-12-10';
    const r = rebalance(p, today);
    const todo = r.tasks.filter((t) => !t.done);
    expect(todo.every((t) => t.date >= today && t.date <= END)).toBe(true);
    expect(r.tasks.find((t) => t.id === p.tasks[0].id)!.date).toBe(p.tasks[0].date);
    const order = p.tasks.filter((t) => !t.done).map((t) => t.id);
    expect([...todo].sort((a, b) => a.date.localeCompare(b.date)).map((t) => t.id)).toEqual(order);
    expect(r.overflow).toBeGreaterThan(0); // 23 vazifa, 16 kun — sig'maydi
  });

  test('kalendarga: faqat bo‘sh vaqtga, joy bo‘lmasa qo‘yilmaydi', () => {
    const p = makePath();
    const placed = placeInCalendar(p.tasks, START, 3, (d) => (d === START ? [{ start: '18:00', end: '19:00', minutes: 60 }] : d === '2026-12-02' ? [{ start: '10:00', end: '10:20', minutes: 20 }] : []));
    expect(placed).toHaveLength(1);
    expect(placed[0]).toMatchObject({ date: START, start: '18:00', end: '18:30' });
  });
});
