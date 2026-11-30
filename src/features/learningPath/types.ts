// SHAXSIY TA'LIM YO'L XARITASI — turlari.

export const PATH_LEVELS = [
  { value: 'yangi', label: 'Noldan' },
  { value: 'boshlangich', label: 'Boshlang‘ich' },
  { value: 'orta', label: 'O‘rta' },
  { value: 'yuqori', label: 'Yuqori' },
] as const;
export type PathLevel = (typeof PATH_LEVELS)[number]['value'];

export const TASK_KINDS = {
  oqish: { label: 'O‘qish', icon: 'book-outline', tone: 'blue' },
  amaliyot: { label: 'Amaliyot', icon: 'construct-outline', tone: 'green' },
  takrorlash: { label: 'Takrorlash', icon: 'refresh-outline', tone: 'violet' },
  test: { label: 'Nazorat testi', icon: 'help-circle-outline', tone: 'amber' },
  loyiha: { label: 'Loyiha', icon: 'rocket-outline', tone: 'pink' },
} as const;
export type PathTaskKind = keyof typeof TASK_KINDS;

export type PathWeek = { index: number; title: string; goal: string; topics: string[] };

export type PathTask = {
  id: string;
  week: number; // 1 dan
  date: string; // "YYYY-MM-DD"
  title: string;
  kind: PathTaskKind;
  minutes: number;
  done: boolean;
  doneAt: number | null;
};

export type LearningPath = {
  id: string;
  topic: string;
  level: PathLevel;
  goal: string;
  startDate: string;
  deadline: string;
  minutesPerDay: number;
  daysPerWeek: 5 | 6 | 7;
  weeks: PathWeek[];
  tasks: PathTask[];
  source: 'ai' | 'shablon';
  planEventIds: string[];
  createdAt: number;
  updatedAt: number;
};
