// BAHOLAR, GPA VA DAVOMAT HISOBI (ekransiz, testlanadi).
//
// Baholash tizimi — "chegaralar" ro'yxati: foiz ≥ min bo'lsa, shu baho va ball.
// Tayyor variantlar: O'zbekiston 5 ballik, 100 ballik → GPA 4.0, xalqaro A–F; hammasini tahrirlash mumkin.

export type GradeBand = { min: number; label: string; points: number };
export type GradingScale = { id: string; name: string; maxPoints: number; bands: GradeBand[] };

export const SCALE_PRESETS: GradingScale[] = [
  {
    id: 'uz5',
    name: '5 ballik (O‘zbekiston)',
    maxPoints: 5,
    bands: [
      { min: 86, label: '5 (a’lo)', points: 5 },
      { min: 71, label: '4 (yaxshi)', points: 4 },
      { min: 56, label: '3 (qoniqarli)', points: 3 },
      { min: 0, label: '2 (qoniqarsiz)', points: 2 },
    ],
  },
  {
    id: 'gpa4',
    name: 'GPA 4.0 (kredit tizimi)',
    maxPoints: 4,
    bands: [
      { min: 90, label: 'A', points: 4 },
      { min: 85, label: 'A-', points: 3.67 },
      { min: 80, label: 'B+', points: 3.33 },
      { min: 75, label: 'B', points: 3 },
      { min: 70, label: 'B-', points: 2.67 },
      { min: 65, label: 'C+', points: 2.33 },
      { min: 60, label: 'C', points: 2 },
      { min: 55, label: 'D', points: 1 },
      { min: 0, label: 'F', points: 0 },
    ],
  },
  {
    id: 'ects',
    name: 'ECTS (A–F)',
    maxPoints: 4,
    bands: [
      { min: 90, label: 'A', points: 4 },
      { min: 80, label: 'B', points: 3 },
      { min: 70, label: 'C', points: 2.5 },
      { min: 60, label: 'D', points: 2 },
      { min: 50, label: 'E', points: 1 },
      { min: 0, label: 'F', points: 0 },
    ],
  },
];

export const GRADE_TYPES = [
  { value: 'joriy', label: 'Joriy' },
  { value: 'oraliq', label: 'Oraliq' },
  { value: 'yakuniy', label: 'Yakuniy' },
  { value: 'mustaqil', label: 'Mustaqil ta’lim' },
  { value: 'test', label: 'Test' },
  { value: 'boshqa', label: 'Boshqa' },
] as const;
export type GradeType = (typeof GRADE_TYPES)[number]['value'];

export type Grade = {
  id: string;
  subject: string;
  title: string;
  score: number;
  maxScore: number;
  weight: number; // ulushi (masalan yakuniy = 2)
  type: GradeType;
  date: string;
  createdAt: number;
  semesterId?: string; // 3.0 — yo'q bo'lsa birinchi semestr (DEFAULT_SEMESTER_ID)
};

export const ATTENDANCE_STATUSES = [
  { value: 'keldi', label: 'Keldi' },
  { value: 'kechikdi', label: 'Kechikdi' },
  { value: 'kelmadi', label: 'Kelmadi' },
  { value: 'sababli', label: 'Sababli' },
] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number]['value'];
export type AttendanceRecord = { id: string; lessonId: string; subject: string; date: string; status: AttendanceStatus; semesterId?: string };

// ---------- 3.0: semestrlar va baholash qoidasi (University Hub) ----------

export const DEFAULT_SEMESTER_ID = 'sem-1';
export type Semester = { id: string; name: string; start: string | null; end: string | null };

// Ko'p universitetlarda: JN (joriy), ON (oraliq), MT (mustaqil ta'lim), YN (yakuniy) — har biri ulush (%)
export type AssessmentPolicy = {
  mode: 'vazn' | 'ulush'; // vazn — har baho o'z vazni bilan (eski usul); ulush — tur bo'yicha foiz ulushlari
  shares: Record<GradeType, number>; // yig'indisi 100 bo'lishi kerak (ulush rejimida)
  passPercent: number; // o'tish chegarasi, %
  admissionMin: number | null; // YN ga kirish uchun YN'dan oldingi natija kamida, % (yo'q — null)
  absenceLimit: number; // qoldirilgan darslar ulushi chegarasi, %
};

export const DEFAULT_POLICY: AssessmentPolicy = {
  mode: 'vazn',
  shares: { joriy: 20, oraliq: 30, mustaqil: 10, yakuniy: 40, test: 0, boshqa: 0 },
  passPercent: 55,
  admissionMin: null,
  absenceLimit: 25,
};

export function forSemester<T extends { semesterId?: string }>(list: T[], semesterId: string): T[] {
  return list.filter((x) => (x.semesterId ?? DEFAULT_SEMESTER_ID) === semesterId);
}

export function validatePolicy(p: AssessmentPolicy): string | null {
  if (p.mode === 'ulush') {
    const values = Object.values(p.shares);
    if (values.some((v) => !Number.isFinite(v) || v < 0 || v > 100)) return 'Ulushlar 0 dan 100 gacha bo‘lsin';
    const sum = values.reduce((n, v) => n + v, 0);
    if (Math.round(sum) !== 100) return `Ulushlar yig‘indisi 100% bo‘lishi kerak (hozir ${Math.round(sum)}%)`;
  }
  if (!Number.isFinite(p.passPercent) || p.passPercent < 0 || p.passPercent > 100) return 'O‘tish chegarasi 0–100%';
  if (p.admissionMin !== null && (!Number.isFinite(p.admissionMin) || p.admissionMin < 0 || p.admissionMin > 100)) return 'YN ga kirish chegarasi 0–100%';
  if (!Number.isFinite(p.absenceLimit) || p.absenceLimit <= 0 || p.absenceLimit > 100) return 'Qoldirish chegarasi 1–100%';
  return null;
}

export type PolicyResult = {
  percent: number | null; // yakuniy (ulush bo'yicha) foiz; kiritilmagan turlar hisobga olinmay normallashtiriladi
  partial: boolean; // hamma turlar bo'yicha baho yo'q — natija taxminiy
  byType: Partial<Record<GradeType, number>>;
  beforeFinal: number | null; // YN'dan oldingi turlar natijasi (YN ga kirish uchun)
  admitted: boolean | null; // YN ga ruxsat (qoida bo'lsa)
};

export function policyPercent(grades: Grade[], policy: AssessmentPolicy): PolicyResult {
  const byType: Partial<Record<GradeType, number>> = {};
  for (const t of GRADE_TYPES.map((x) => x.value)) {
    const p = weightedPercent(grades.filter((g) => g.type === t));
    if (p !== null) byType[t] = p;
  }
  const active = (Object.keys(policy.shares) as GradeType[]).filter((t) => policy.shares[t] > 0);
  const combine = (types: GradeType[]) => {
    const present = types.filter((t) => byType[t] !== undefined);
    const w = present.reduce((n, t) => n + policy.shares[t], 0);
    return w === 0 ? null : round1(present.reduce((n, t) => n + byType[t]! * policy.shares[t], 0) / w);
  };
  const percent = combine(active);
  const beforeFinal = combine(active.filter((t) => t !== 'yakuniy'));
  return {
    percent,
    partial: active.some((t) => byType[t] === undefined),
    byType,
    beforeFinal,
    admitted: policy.admissionMin === null || beforeFinal === null ? null : beforeFinal >= policy.admissionMin,
  };
}

// Chegaralar to'g'riligini tekshirish (tahrirlashda)
export function validateScale(bands: GradeBand[]): string | null {
  if (bands.length < 2) return 'Kamida 2 ta baho bo‘lishi kerak';
  const sorted = [...bands].sort((a, b) => b.min - a.min);
  if (sorted.some((b) => !b.label.trim())) return 'Har bir bahoning nomi bo‘lsin';
  if (sorted.some((b) => !Number.isFinite(b.min) || b.min < 0 || b.min > 100)) return 'Foiz 0 dan 100 gacha bo‘lsin';
  if (new Set(sorted.map((b) => b.min)).size !== sorted.length) return 'Ikki bahoning chegarasi bir xil bo‘lmasin';
  if (sorted.at(-1)!.min !== 0) return 'Eng past baho 0% dan boshlanishi kerak';
  if (sorted.some((b) => !Number.isFinite(b.points) || b.points < 0)) return 'Ball manfiy bo‘lmasin';
  return null;
}

export function bandFor(percent: number, scale: GradingScale): GradeBand {
  const sorted = [...scale.bands].sort((a, b) => b.min - a.min);
  return sorted.find((b) => percent >= b.min) ?? sorted[sorted.length - 1];
}

export type SubjectResult = {
  subject: string;
  percent: number | null; // vaznli o'rtacha foiz
  band: GradeBand | null;
  credits: number;
  gradesCount: number;
  attendance: number | null; // foiz
  absences: number;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

export function weightedPercent(grades: Grade[]): number | null {
  const valid = grades.filter((g) => g.maxScore > 0 && g.weight > 0);
  const w = valid.reduce((n, g) => n + g.weight, 0);
  if (w === 0) return null;
  return round1(valid.reduce((n, g) => n + (Math.min(g.score, g.maxScore) / g.maxScore) * 100 * g.weight, 0) / w);
}

export function attendanceRate(records: AttendanceRecord[]): number | null {
  const counted = records.filter((r) => r.status !== 'sababli');
  if (counted.length === 0) return null;
  return Math.round((counted.filter((r) => r.status === 'keldi' || r.status === 'kechikdi').length / counted.length) * 100);
}

export function subjectResults(
  subjects: string[],
  grades: Grade[],
  attendance: AttendanceRecord[],
  scale: GradingScale,
  credits: Record<string, number>,
  policy?: AssessmentPolicy,
): SubjectResult[] {
  const all = [...new Set([...subjects, ...grades.map((g) => g.subject), ...attendance.map((a) => a.subject)])].filter(Boolean);
  return all
    .map((subject) => {
      const gs = grades.filter((g) => g.subject === subject);
      const at = attendance.filter((a) => a.subject === subject);
      const percent = policy?.mode === 'ulush' ? policyPercent(gs, policy).percent : weightedPercent(gs);
      return {
        subject,
        percent,
        band: percent === null ? null : bandFor(percent, scale),
        credits: credits[subject] ?? 1,
        gradesCount: gs.length,
        attendance: attendanceRate(at),
        absences: at.filter((a) => a.status === 'kelmadi').length,
      };
    })
    .sort((a, b) => a.subject.localeCompare(b.subject));
}

// Kumulyativ GPA — semestrlar natijalari birlashtiriladi (kredit bo'yicha vaznlanadi)
export function cumulativeGpa(perSemester: SubjectResult[][]): number | null {
  return computeGpa(perSemester.flat());
}

// O'tilgan kreditlar — natijasi o'tish chegarasidan yuqori fanlar
export function earnedCredits(results: SubjectResult[], passPercent: number): number {
  return results.filter((r) => r.percent !== null && r.percent >= passPercent).reduce((n, r) => n + r.credits, 0);
}

// GPA = Σ(kredit × ball) / Σ kredit — faqat bahosi bor fanlar
export function computeGpa(results: SubjectResult[]): number | null {
  const graded = results.filter((r) => r.band && r.credits > 0);
  const total = graded.reduce((n, r) => n + r.credits, 0);
  if (total === 0) return null;
  return Math.round((graded.reduce((n, r) => n + r.credits * r.band!.points, 0) / total) * 100) / 100;
}
