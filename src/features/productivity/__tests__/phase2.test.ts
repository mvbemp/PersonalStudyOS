// 3.0 · BOSQICH 2 TESTLARI: odatlar va streak, Eisenhower, haftalik tahlil, kunlik hisobot,
// hisobot eslatmalari, maqsad/odat store'i, AI hisobot javobi tekshiruvi.

import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { validateAiBriefing } from '@/features/briefing/aiBriefing';
import { briefingForAi, buildEvening, buildMorning, type BriefingData } from '@/features/briefing/build';
import type { FocusSession } from '@/features/focus/store';
import { buildNotificationPlan } from '@/features/planner/notifications';
import { productivityTips, weeklyStats } from '@/features/productivity/analytics';
import { groupByQuadrant, quadrantOf } from '@/features/productivity/eisenhower';
import { bestStreak, completionRate, currentStreak, habitsForDay, weekStartISO } from '@/features/productivity/habits';
import { useProductivityStore } from '@/features/productivity/store';
import { ALL_DAYS, DEFAULT_BRIEFING, type Habit } from '@/features/productivity/types';
import type { Lesson } from '@/features/schedule/types';
import { DEFAULT_REMINDERS } from '@/features/settings/store';
import type { Task } from '@/features/study/types';

jest.mock('expo-notifications', () => ({ AndroidImportance: {}, IosAuthorizationStatus: {}, SchedulableTriggerInputTypes: {} }));

// 2026-11-30 — dushanba
const MON = '2026-11-30';
const at = (iso: string, h: number, m = 0) => new Date(`${iso}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`);
const task = (o: Partial<Task>): Task => ({ id: Math.random().toString(36), title: 'V', kind: 'vazifa', subject: '', dueDate: null, priority: 'orta', note: '', done: false, createdAt: 0, completedAt: null, ...o });
const habit = (o: Partial<Habit> = {}): Habit => ({ id: 'h', title: 'Kitob', icon: 'book-outline', tone: 'amber', days: ALL_DAYS, createdAt: at('2026-11-01', 8).getTime(), archived: false, ...o });
const session = (iso: string, h: number, minutes: number, subject = ''): FocusSession => ({ id: `${iso}${h}`, startedAt: at(iso, h).getTime(), minutes, subject });

describe('Odatlar va streak', () => {
  test('har kungi odat: bugun bajarilmagan bo‘lsa streak uzilmaydi', () => {
    const done = ['2026-11-27', '2026-11-28', '2026-11-29'];
    expect(currentStreak(habit(), done, MON)).toBe(3);
    expect(currentStreak(habit(), [...done, MON], MON)).toBe(4);
  });

  test('bir kun o‘tkazib yuborilsa — streak uziladi', () => {
    expect(currentStreak(habit(), ['2026-11-26', '2026-11-27', '2026-11-29'], MON)).toBe(1);
  });

  test('faqat rejadagi kunlar sanaladi (Du/Cho/Ju)', () => {
    const h = habit({ days: [1, 3, 5] });
    // 23 (Du), 25 (Cho), 27 (Ju), 30 (Du) — oradagi dam kunlari uzmaydi
    expect(currentStreak(h, ['2026-11-23', '2026-11-25', '2026-11-27', MON], MON)).toBe(4);
    expect(bestStreak(h, ['2026-11-23', '2026-11-25', '2026-11-27', MON])).toBe(4);
    expect(completionRate(h, ['2026-11-25', '2026-11-27'], MON, 7)).toEqual({ done: 2, planned: 3, percent: 67 });
    expect(habitsForDay([h], '2026-11-29')).toEqual([]); // yakshanba — dam
  });

  test('eng uzun streak va hafta boshi', () => {
    expect(bestStreak(habit(), ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-10', '2026-11-11'])).toBe(3);
    expect(weekStartISO('2026-12-06')).toBe(MON); // yakshanba → shu haftaning dushanbasi
    expect(weekStartISO(MON)).toBe(MON);
  });
});

describe('Eisenhower matritsasi', () => {
  test('to‘rt chorak', () => {
    expect(quadrantOf(task({ priority: 'yuqori', dueDate: '2026-12-01' }), MON)).toBe('darhol');
    expect(quadrantOf(task({ kind: 'imtihon', dueDate: '2026-12-20' }), MON)).toBe('rejala');
    expect(quadrantOf(task({ priority: 'orta', dueDate: '2026-11-28' }), MON)).toBe('tugat'); // muddati o'tgan
    expect(quadrantOf(task({ priority: 'past', dueDate: null }), MON)).toBe('keyin');
  });
  test('bajarilganlar chiqmaydi, muddati yaqini oldin', () => {
    const g = groupByQuadrant([task({ priority: 'yuqori', dueDate: '2026-12-02', title: 'B' }), task({ priority: 'yuqori', dueDate: '2026-12-01', title: 'A' }), task({ priority: 'yuqori', dueDate: MON, done: true })], MON);
    expect(g.darhol.map((t) => t.title)).toEqual(['A', 'B']);
  });
});

const lessons: Lesson[] = [
  { id: 'L1', day: 1, start: '08:30', end: '09:50', subject: 'Fizika', room: '204', teacher: '', type: 'Ma’ruza' },
  { id: 'L2', day: 1, start: '10:00', end: '11:20', subject: 'Tarix', room: '', teacher: '', type: 'Seminar' },
  { id: 'L3', day: 2, start: '09:00', end: '10:20', subject: 'Fizika', room: '', teacher: '', type: 'Amaliyot' },
];

describe('Haftalik tahlil', () => {
  const data = {
    sessions: [session('2026-11-25', 20, 50, 'Fizika'), session('2026-11-28', 20, 50, 'Fizika'), session('2026-11-29', 9, 25, 'Fizika'), session('2026-11-18', 20, 200, 'Fizika')],
    tasks: [task({ title: 'Eski', dueDate: '2026-11-20' }), task({ done: true, completedAt: at('2026-11-29', 12).getTime() })],
    lessons,
    habits: [habit()],
    habitLog: { h: ['2026-11-29', MON] },
  };

  test('raqamlar', () => {
    const s = weeklyStats(data, MON);
    expect(s.days).toHaveLength(7);
    expect(s.days[6].date).toBe(MON);
    expect(s.totalFocus).toBe(125);
    expect(s.totalTasksDone).toBe(1);
    expect(s.bestHour).toBe(20);
    expect(s.neglected.map((n) => n.subject)).toEqual(['Tarix']); // jadvalda bor, o'qilmagan
    expect(s.overdue.map((t) => t.title)).toEqual(['Eski']);
    expect(s.habitPercent).toBe(29); // 7 kundan 2
    expect(s.focusChange).toBe(-37); // 200 → 125 (−37.5 yaxlitlanadi)
  });

  test('mahalliy tavsiyalar AI’siz chiqadi', () => {
    const tips = productivityTips(weeklyStats(data, MON), MON);
    expect(tips.join(' ')).toContain('Eski');
    expect(tips.join(' ')).toContain('20:00');
    expect(tips.join(' ')).toContain('Tarix');
  });

  test('ma’lumot kam bo‘lsa eng samarali soat aytilmaydi', () => {
    expect(weeklyStats({ ...data, sessions: [session('2026-11-29', 9, 25)] }, MON).bestHour).toBeNull();
  });
});

const base: BriefingData = {
  lessons,
  tasks: [],
  events: [],
  sessions: [],
  transactions: [{ id: 'x', type: 'xarajat', amount: 30000, category: 'ovqat', date: MON, note: 'tushlik', createdAt: 0 }],
  budget: { monthlyLimit: 20000, categoryLimits: {}, warnAt: 0.8 },
  goals: [],
  habits: [habit()],
  habitLog: {},
};

describe('Ertalabki hisobot', () => {
  test('darslar, keyingi dars, vazifalar, imtihon, bo‘sh vaqt', () => {
    const r = buildMorning(
      {
        ...base,
        tasks: [task({ title: 'Referat', dueDate: MON }), task({ title: 'Kechikkan', dueDate: '2026-11-25' }), task({ title: 'Fizika imtihoni', kind: 'imtihon', dueDate: '2026-12-02' })],
        goals: [{ id: 'g', title: '2 bob', scope: 'kun', period: MON, deadline: null, progress: 0, done: false, createdAt: 0, completedAt: null }],
      },
      at(MON, 9, 0),
      false,
    );
    expect(r.lessons.map((l) => l.id)).toEqual(['L1', 'L2']);
    expect(r.nextLesson).toMatchObject({ lesson: { id: 'L2' }, inMinutes: 60 });
    expect(r.dueToday.map((t) => t.title)).toEqual(['Referat']);
    expect(r.overdue.map((t) => t.title)).toEqual(['Kechikkan']);
    expect(r.exams[0]).toMatchObject({ days: 2 });
    expect(r.freeSlots.length).toBeGreaterThan(0);
    expect(r.freeSlots.every((f) => f.start >= '09:00')).toBe(true); // o'tgan vaqt hisobga olinmaydi
    expect(r.goals.map((g) => g.title)).toEqual(['2 bob']);
    expect(r.habits).toHaveLength(1);
    expect(r.finance).toBeNull(); // moliya o'chiq
    expect(r.tips.join(' ')).toContain('muddati o‘tgan');
  });

  test('moliya faqat yoqilganda, byudjetdan oshganini aytadi', () => {
    const r = buildMorning(base, at(MON, 7), true);
    expect(r.finance).toEqual({ spentToday: 30000, monthSpent: 30000, monthLeft: -10000 });
    expect(r.tips.join(' ')).toContain('byudjet');
  });

  test('AI’ga yuboriladigan matnda izoh yo‘q, moliya faqat ruxsat bilan', () => {
    const withF = briefingForAi('ertalab', buildMorning(base, at(MON, 7), true));
    const noF = briefingForAi('ertalab', buildMorning(base, at(MON, 7), false));
    expect(withF).toContain('Moliya');
    expect(noF).not.toContain('Moliya');
    expect(withF).not.toContain('tushlik');
  });
});

describe('Kechki hisobot', () => {
  test('bajarilgan/bajarilmagan, fokus, odatlar, ertangi kun, ko‘rsatkich', () => {
    const r = buildEvening(
      {
        ...base,
        tasks: [
          task({ title: 'Bajarildi', done: true, completedAt: at(MON, 15).getTime() }),
          task({ title: 'Qoldi', dueDate: MON }),
          task({ title: 'Ertaga', dueDate: '2026-12-01' }),
          task({ title: 'Imtihon', kind: 'imtihon', dueDate: '2026-12-02' }),
        ],
        sessions: [session(MON, 14, 60)],
        habitLog: { h: [MON] },
      },
      at(MON, 21),
      false,
    );
    expect(r.completed.map((t) => t.title)).toEqual(['Bajarildi']);
    expect(r.missed.map((t) => t.title)).toEqual(['Qoldi']);
    expect(r.focusMinutes).toBe(60);
    expect(r.habits).toEqual({ done: 1, total: 1 });
    expect(r.expenses).toBeNull();
    expect(r.tomorrow).toMatchObject({ lessons: 1, firstLesson: '09:00' });
    expect(r.tomorrow.dueTasks.map((t) => t.title)).toEqual(['Ertaga']);
    expect(r.tomorrow.exams.map((t) => t.title)).toEqual(['Imtihon']);
    // vazifa 0.5*40 + fokus 0.5*30 + odat 1*20 + maqsad yo'q 0.5*10 = 60
    expect(r.score).toBe(60);
  });
});

describe('Hisobot eslatmalari', () => {
  const plan = (briefing: { morning: string | null; evening: string | null }, now = at(MON, 8)) =>
    buildNotificationPlan({ lessons: [], tasks: [], events: [], briefing }, { ...DEFAULT_REMINDERS, enabled: true }, now);

  test('ertalab va kechqurun — har kungi, bosilganda hisobot ochiladi', () => {
    const p = plan({ morning: '07:30', evening: '21:00' });
    const morning = p.find((n) => n.id.endsWith('hisobot:ertalab'))!;
    const evening = p.find((n) => n.id.endsWith('hisobot:kechqurun'))!;
    expect(morning.trigger).toEqual({ kind: 'daily', hour: 7, minute: 30 });
    expect(morning.url).toBe('/kunlik-hisobot?tur=ertalab');
    expect(new Date(morning.nextAt).getDate()).toBe(1); // 07:30 o'tgan — ertaga
    expect(evening.nextAt).toBe(at(MON, 21).getTime());
  });

  test('o‘chiq bo‘lsa yoki umumiy eslatmalar o‘chiq bo‘lsa — qo‘yilmaydi', () => {
    expect(plan({ morning: null, evening: null })).toEqual([]);
    expect(buildNotificationPlan({ lessons: [], tasks: [], events: [], briefing: { morning: '07:00', evening: null } }, { ...DEFAULT_REMINDERS, enabled: false })).toEqual([]);
  });
});

describe('Maqsad va odat store', () => {
  beforeEach(() => {
    useProductivityStore.setState({ goals: [], habits: [], habitLog: {}, briefing: DEFAULT_BRIEFING });
  });

  test('maqsad: takror himoyasi, belgilash, progress', () => {
    const st = useProductivityStore.getState();
    const id = st.addGoal({ title: ' 2 ta bob  o‘qish ', scope: 'kun' })!;
    expect(id).toBeTruthy();
    expect(st.addGoal({ title: '2 ta bob o‘qish', scope: 'kun' })).toBeNull();
    expect(st.addGoal({ title: '   ', scope: 'kun' })).toBeNull();
    st.toggleGoal(id);
    expect(useProductivityStore.getState().goals[0]).toMatchObject({ title: '2 ta bob o‘qish', done: true, progress: 100 });
    const p = st.addGoal({ title: 'IELTS 7', scope: 'shaxsiy' })!;
    st.setGoalProgress(p, 130);
    expect(useProductivityStore.getState().goals.find((g) => g.id === p)).toMatchObject({ progress: 100, done: true });
  });

  test('odat: takror himoyasi, kun belgilash/bekor qilish, o‘chirish tarixini ham o‘chiradi', () => {
    const st = useProductivityStore.getState();
    const id = st.addHabit({ title: 'Sport', icon: 'barbell-outline', tone: 'green', days: [1, 1, 3] })!;
    expect(useProductivityStore.getState().habits[0].days).toEqual([1, 3]);
    expect(st.addHabit({ title: 'sport', icon: 'barbell-outline', tone: 'green', days: [1] })).toBeNull();
    expect(st.addHabit({ title: 'Kunsiz', icon: 'barbell-outline', tone: 'green', days: [] })).toBeNull();
    st.toggleHabitDay(id, MON);
    st.toggleHabitDay(id, '2026-11-28');
    expect(useProductivityStore.getState().habitLog[id]).toEqual(['2026-11-28', MON]);
    st.toggleHabitDay(id, MON);
    expect(useProductivityStore.getState().habitLog[id]).toEqual(['2026-11-28']);
    st.deleteHabit(id);
    expect(useProductivityStore.getState().habitLog[id]).toBeUndefined();
  });
});

describe('AI hisobot javobi tekshiruvi', () => {
  test('noto‘g‘ri vaqt va bo‘sh qatorlar tashlanadi, tartiblanadi', () => {
    const r = validateAiBriefing({ summary: ' Yaxshi kun ', plan: [{ time: '25:00', title: 'X' }, { time: '14:00', title: 'Fizika' }, { time: '09:30', title: 'Tarix' }, { time: '10:00', title: ' ' }], tips: ['a', 5, ''] });
    expect(r).toEqual({ summary: 'Yaxshi kun', plan: [{ time: '09:30', title: 'Tarix' }, { time: '14:00', title: 'Fizika' }], tips: ['a'] });
    expect(validateAiBriefing({ plan: [] })).toBeNull();
    expect(validateAiBriefing('matn')).toBeNull();
  });
});
